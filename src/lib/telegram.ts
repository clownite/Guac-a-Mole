import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { sql } from "./db";

export type TelegramUser = { id: string; name?: string; photoUrl?: string };

export function safeTelegramPhotoUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 500) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    const host = url.hostname.toLowerCase();
    const allowed =
      host === "t.me" ||
      host === "telegram.org" ||
      host.endsWith(".telegram.org") ||
      host === "telesco.pe" ||
      host.endsWith(".telesco.pe");
    return allowed ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

const LOGIN_FIELDS = ["auth_date", "first_name", "id", "last_name", "photo_url", "username"] as const;

export function telegramUserFrom(request: Request): TelegramUser | null {
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  const initData = request.headers.get("x-telegram-init-data")?.trim() ?? "";
  if (!token || !initData || initData.length > 4096) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash") ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hash)) return null;
  params.delete("hash");

  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const computed = createHmac("sha256", secret).update(dataCheck).digest("hex");
  const left = Buffer.from(computed, "hex");
  const right = Buffer.from(hash, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;

  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;

  try {
    const user = JSON.parse(params.get("user") ?? "") as { id?: unknown; first_name?: unknown; last_name?: unknown; username?: unknown; photo_url?: unknown };
    if (typeof user.id !== "number" && typeof user.id !== "string") return null;
    const parts = [user.first_name, user.last_name].filter((part) => typeof part === "string") as string[];
    const name = parts.join(" ").trim() || (typeof user.username === "string" ? user.username : "");
    return { id: String(user.id), name: name || undefined, photoUrl: safeTelegramPhotoUrl(user.photo_url) };
  } catch {
    return null;
  }
}

export function telegramLoginFrom(fields: Record<string, string>): TelegramUser | null {
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  const hash = fields.hash ?? "";
  if (!token || !/^[0-9a-f]{64}$/i.test(hash)) return null;

  const data: Record<string, string> = {};
  for (const key of Object.keys(fields)) {
    if (key === "hash" || key === "state") continue;
    if (!LOGIN_FIELDS.includes(key as (typeof LOGIN_FIELDS)[number])) return null;
    if (fields[key]) data[key] = fields[key];
  }
  if (!/^\d{1,20}$/.test(data.id ?? "") || !/^\d{1,12}$/.test(data.auth_date ?? "")) return null;

  const dataCheck = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key]}`)
    .join("\n");
  const secret = createHash("sha256").update(token).digest();
  const computed = createHmac("sha256", secret).update(dataCheck).digest("hex");
  const left = Buffer.from(computed, "hex");
  const right = Buffer.from(hash, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  const age = Date.now() / 1000 - Number(data.auth_date);
  if (age < -60 || age > 600) return null;

  const name = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
  return { id: data.id, name: name || data.username || "Avocado", photoUrl: safeTelegramPhotoUrl(data.photo_url) };
}

export async function consumeTelegramLogin(hash: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/i.test(hash)) return false;
  const rows = await sql<{ hash: string }>(
    `insert into telegram_login_hashes (hash) values ($1)
     on conflict (hash) do nothing
     returning hash`,
    [hash.toLowerCase()],
  );
  return Boolean(rows[0]);
}

export async function telegramBotUsername(): Promise<string | null> {
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  if (!token) return null;
  const cache = globalThis as unknown as { telegramBotUsername?: string };
  if (cache.telegramBotUsername) return cache.telegramBotUsername;
  const response = await fetch(`https://api.telegram.org/bot${token}/getMe`, { cache: "no-store" });
  if (!response.ok) return null;
  const body = (await response.json()) as { ok?: boolean; result?: { username?: unknown } };
  const username = typeof body.result?.username === "string" ? body.result.username : "";
  if (!body.ok || !/^[A-Za-z0-9_]{5,32}$/.test(username)) return null;
  cache.telegramBotUsername = username;
  return username;
}
