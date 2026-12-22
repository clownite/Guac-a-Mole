import { sql } from "./db";
import { imageBytes } from "./share-image";
import { safeTelegramPhotoUrl } from "./telegram";

const FRESH_MS = 12 * 60 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
const MAX_BYTES = 400_000;
const FETCH_MS = 4000;

type PhotoRow = {
  id: string;
  telegram_id: string | null;
  telegram_photo: unknown;
  telegram_photo_type: string | null;
  telegram_photo_at: Date | string | null;
};

function fresh(at: Date | string | null, hasPhoto: boolean) {
  if (!at) return false;
  const time = at instanceof Date ? at.getTime() : Date.parse(at);
  const windowMs = hasPhoto ? FRESH_MS : RETRY_MS;
  return Number.isFinite(time) && Date.now() - time < windowMs;
}

function imageKind(bytes: Buffer): { type: string } | null {
  if (bytes.length < 32 || bytes.length > MAX_BYTES) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { type: "image/png" };
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") {
    return { type: "image/webp" };
  }
  return null;
}

async function readBytes(response: Response) {
  if (!response.ok) return null;
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) return null;
  const reader = response.body?.getReader();
  if (!reader) return null;
  const chunks: Buffer[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(Buffer.from(value));
  }
  const bytes = Buffer.concat(chunks);
  const kind = imageKind(bytes);
  return kind ? { bytes, type: kind.type } : null;
}

async function fetchPhotoUrl(photoUrl: string) {
  let url = safeTelegramPhotoUrl(photoUrl);
  for (let hop = 0; hop < 3 && url; hop++) {
    const response = await fetch(url, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(FETCH_MS) });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      url = location ? safeTelegramPhotoUrl(new URL(location, url).toString()) : undefined;
      continue;
    }
    return readBytes(response);
  }
  return null;
}

async function fetchBotPhoto(telegramId: string) {
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  if (!token || !/^\d{1,20}$/.test(telegramId)) return null;
  const listed = await fetch(
    `https://api.telegram.org/bot${token}/getUserProfilePhotos?user_id=${telegramId}&limit=1`,
    { cache: "no-store", signal: AbortSignal.timeout(FETCH_MS) },
  );
  if (!listed.ok) return null;
  const body = (await listed.json()) as {
    ok?: boolean;
    result?: { total_count?: unknown; photos?: { file_id?: unknown; width?: unknown }[][] };
  };
  if (!body.ok) return null;
  const sizes = body.result?.photos?.[0] ?? [];
  if (sizes.length === 0) return body.result?.total_count === 0 ? "none" : null;
  const chosen =
    sizes.find((size) => typeof size.width === "number" && size.width >= 160 && typeof size.file_id === "string") ??
    [...sizes].reverse().find((size) => typeof size.file_id === "string");
  const fileId = typeof chosen?.file_id === "string" ? chosen.file_id : "";
  if (!fileId || fileId.length > 512) return null;

  const file = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_MS),
  });
  if (!file.ok) return null;
  const fileBody = (await file.json()) as { ok?: boolean; result?: { file_path?: unknown } };
  const filePath = typeof fileBody.result?.file_path === "string" ? fileBody.result.file_path : "";
  if (!fileBody.ok || !/^[A-Za-z0-9_./-]{1,200}$/.test(filePath) || filePath.includes("..")) return null;

  const download = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_MS),
  });
  return readBytes(download);
}

async function savePhoto(playerId: string, photo: { bytes: Buffer; type: string } | null) {
  await sql(
    `update players
     set telegram_photo = $2, telegram_photo_type = $3, telegram_photo_at = now()
     where id = $1`,
    [playerId, photo?.bytes ?? null, photo?.type ?? null],
  );
}

export async function refreshTelegramPhoto(playerId: string, photoUrl?: string) {
  const rows = await sql<PhotoRow>(
    "select id, telegram_id, telegram_photo, telegram_photo_type, telegram_photo_at from players where id = $1",
    [playerId],
  );
  const row = rows[0];
  const hasPhoto = Boolean(imageBytes(row?.telegram_photo));
  if (!row?.telegram_id || fresh(row.telegram_photo_at, hasPhoto)) return;

  try {
    const fromUrl = photoUrl ? await fetchPhotoUrl(photoUrl) : null;
    if (fromUrl) {
      await savePhoto(playerId, fromUrl);
      return;
    }
    const bot = await fetchBotPhoto(row.telegram_id);
    if (bot && bot !== "none") {
      await savePhoto(playerId, bot);
      return;
    }
    if (bot === "none") await savePhoto(playerId, null);
  } catch {
    // Keep the previous photo if Telegram does not answer.
  }
}

export async function refreshBoardPhotos(playerIds: string[]) {
  const unique = [...new Set(playerIds)].slice(0, 20);
  if (unique.length === 0) return;
  const rows = await sql<{ id: string }>(
    `select id from players
     where id = any($1::text[])
       and telegram_id is not null
       and (
         (telegram_photo is null and (telegram_photo_at is null or telegram_photo_at < now() - interval '10 minutes'))
         or (telegram_photo is not null and (telegram_photo_at is null or telegram_photo_at < now() - interval '12 hours'))
       )
     order by (telegram_photo is null) desc, telegram_photo_at asc nulls first
     limit 12`,
    [unique],
  );
  for (let i = 0; i < rows.length; i += 3) {
    await Promise.all(rows.slice(i, i + 3).map((row) => refreshTelegramPhoto(row.id)));
  }
}

export async function clearTelegramPhoto(playerId: string) {
  await sql(
    "update players set telegram_photo = null, telegram_photo_type = null, telegram_photo_at = null where id = $1",
    [playerId],
  );
}

export async function readTelegramPhoto(playerId: string) {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(playerId)) return null;
  const rows = await sql<{ telegram_photo: unknown; telegram_photo_type: string | null }>(
    "select telegram_photo, telegram_photo_type from players where id = $1 and telegram_id is not null",
    [playerId],
  );
  const bytes = imageBytes(rows[0]?.telegram_photo);
  const kind = bytes ? imageKind(bytes) : null;
  if (!bytes || !kind) return null;
  const stored = rows[0]?.telegram_photo_type;
  return { bytes, type: stored === kind.type ? stored : kind.type };
}
