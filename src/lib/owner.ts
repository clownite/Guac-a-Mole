import { sql } from "./db";
import { currentPlayer } from "./session";
import { telegramUserFrom } from "./telegram";

export function ownerTelegramId() {
  return process.env.OWNER_TELEGRAM_ID?.trim() ?? "";
}

export function isOwnerRequest(request: Request) {
  const configured = ownerTelegramId();
  const telegram = telegramUserFrom(request);
  if (configured && configured !== "local" && telegram?.id === configured) return true;
  const published = Boolean(process.env.CURSOR_APP_ID?.trim());
  const bot = Boolean(process.env.BOT_TOKEN?.trim());
  return !published && !bot && configured === "local";
}

export async function requestIsOwner(request: Request) {
  if (isOwnerRequest(request)) return true;
  const configured = ownerTelegramId();
  if (!configured || configured === "local") return false;
  const me = await currentPlayer(request);
  if (!me) return false;
  const rows = await sql<{ telegram_id: string | null }>("select telegram_id from players where id = $1", [me.id]);
  return rows[0]?.telegram_id === configured;
}
