import { getPlayer } from "@/lib/game";
import { json } from "@/lib/http";
import { maintenanceBlocks } from "@/lib/maintenance";
import { refuseCrossSite, relinkTelegram } from "@/lib/session";
import { telegramUserFrom } from "@/lib/telegram";
import { refreshTelegramPhoto } from "@/lib/telegram-photo";

export async function POST(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  const blocked = await maintenanceBlocks(request);
  if (blocked) return json({ error: blocked.message, maintenance: true, message: blocked.message }, 503);
  const opened = await relinkTelegram(request);
  if ("error" in opened) return json({ error: opened.error }, opened.status);
  if (!("playerId" in opened)) return json({ error: "Collegamento non riuscito" }, 400);
  const player = await getPlayer(opened.playerId);
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  await refreshTelegramPhoto(opened.playerId, telegramUserFrom(request)?.photoUrl).catch(() => undefined);
  const headers = new Headers();
  if (opened.setCookie) headers.set("set-cookie", opened.setCookie);
  return json({ player }, 200, headers);
}
