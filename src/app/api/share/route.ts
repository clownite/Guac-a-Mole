import { randomBytes } from "node:crypto";
import { formatCaptureDate } from "@/lib/card-piece";
import { CARDS } from "@/lib/data";
import { getPlayer } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";
import { sql } from "@/lib/db";
import { allowShare } from "@/lib/session";
import { telegramUserFrom } from "@/lib/telegram";

const PUBLIC_ORIGIN = "https://guacha-league.apps.grok.bot";
const MAX_IMAGE_CHARS = 1_800_000;
const MAX_BODY_BYTES = 2_000_000;

async function readShareBody(request: Request) {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const length = Number(declared);
    if (!Number.isFinite(length) || length > MAX_BODY_BYTES) return null;
  }
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as { cardId?: unknown; image?: unknown; thumb?: unknown };
  } catch {
    return null;
  }
}

function jpegFromBase64(value: string) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length > MAX_IMAGE_CHARS) return null;
  const image = Buffer.from(value, "base64");
  if (image.length < 32 || image.length > 1_200_000) return null;
  if (image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) return null;
  if (image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9) return null;
  return image;
}

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;

  const body = await readShareBody(request);
  if (!body) return json({ error: "Immagine della carta non valida" }, 400);

  let cardId = "";
  let imageText = "";
  let thumbText = "";
  if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
  if (typeof body.image === "string") imageText = body.image;
  if (typeof body.thumb === "string") thumbText = body.thumb;

  const card = CARDS.find((item) => item.id === cardId);
  const player = await getPlayer(auth.player.id);
  if (!card || !player?.cards.includes(cardId)) return json({ error: "Questa carta non è tua" }, 400);

  const telegram = telegramUserFrom(request);
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!telegram || !token || !published) {
    return json({ error: "Apri Guacha League da Telegram per scegliere la chat" }, 400);
  }
  const linked = await sql<{ telegram_id: string | null }>(
    "select telegram_id from players where id = $1",
    [auth.player.id],
  );
  if (!linked[0]?.telegram_id || linked[0].telegram_id !== telegram.id) {
    return json({ error: "Collega Telegram per condividere la carta" }, 400);
  }

  const image = jpegFromBase64(imageText);
  const thumb = jpegFromBase64(thumbText);
  if (!image || !thumb) return json({ error: "Immagine della carta non valida" }, 400);

  if (!(await allowShare(auth.player.id))) return json({ error: "Troppe condivisioni. Riprova tra poco." }, 429);

  await sql("delete from card_shares where created_at < now() - ($1 * interval '1 hour')", [2]);
  await sql(
    `delete from card_shares
     where player_id = $1
       and id not in (
         select id from card_shares
         where player_id = $1
         order by created_at desc
         limit 1
       )`,
    [auth.player.id],
  );
  const id = randomBytes(24).toString("base64url");
  await sql(
    "insert into card_shares (id, player_id, card_id, image, thumb) values ($1, $2, $3, $4, $5)",
    [id, auth.player.id, cardId, image, thumb],
  );

  const capture = player.captures[cardId];
  const caption = capture
    ? `${card.title} · ATK ${card.atk} · DEF ${card.def} · #${capture.serial} · Catturata il ${formatCaptureDate(capture.capturedAt)}`
    : `${card.title} · ATK ${card.atk} · DEF ${card.def}`;
  const photoUrl = `${PUBLIC_ORIGIN}/api/share/${id}/card.jpg`;
  const thumbUrl = `${PUBLIC_ORIGIN}/api/share/${id}/thumb.jpg`;
  const userId = Number(telegram.id);
  if (!Number.isSafeInteger(userId)) {
    await sql("delete from card_shares where id = $1", [id]);
    return json({ error: "Account Telegram non valido" }, 400);
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/savePreparedInlineMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      result: {
        type: "photo",
        id: id.slice(0, 64),
        photo_url: photoUrl,
        thumbnail_url: thumbUrl,
        photo_width: 720,
        photo_height: 1080,
        title: card.title,
        description: caption,
        caption,
      },
      allow_user_chats: true,
      allow_group_chats: true,
      allow_channel_chats: true,
    }),
  });
  const prepared = (await response.json().catch(() => null)) as { ok?: boolean; result?: { id?: unknown } } | null;
  const messageId = typeof prepared?.result?.id === "string" ? prepared.result.id : "";
  if (!response.ok || !prepared?.ok || !messageId) {
    await sql("delete from card_shares where id = $1", [id]);
    return json({ error: "Telegram non ha preparato la carta. Riprova." }, 502);
  }
  return json({ messageId });
}
