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
