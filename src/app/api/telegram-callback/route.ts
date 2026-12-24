import { getPlayer } from "@/lib/game";
import { clearTelegramLoginState, openTelegramLogin, telegramLoginStateMatches } from "@/lib/session";
import { consumeTelegramLogin, telegramLoginFrom } from "@/lib/telegram";
import { refreshTelegramPhoto } from "@/lib/telegram-photo";

function redirect(request: Request, location: string, sessionCookie?: string) {
  const headers = new Headers({ location });
  headers.append("set-cookie", clearTelegramLoginState(request));
  if (sessionCookie) headers.append("set-cookie", sessionCookie);
  return new Response(null, { status: 303, headers });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? "";
  if (!(await telegramLoginStateMatches(request, state))) return redirect(request, "/?telegram=errore");

  const fields: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    if (key !== "state") fields[key] = value;
  });
  const telegram = telegramLoginFrom(fields);
  if (!telegram || !(await consumeTelegramLogin(fields.hash ?? ""))) return redirect(request, "/?telegram=errore");
  const { readMaintenance } = await import("@/lib/maintenance");
  const { ownerTelegramId } = await import("@/lib/owner");
  const maintenance = await readMaintenance();
  if (maintenance.on && telegram.id !== ownerTelegramId()) return redirect(request, "/?maintenance=1");

  const opened = await openTelegramLogin(request, telegram);
  if ("error" in opened || !("playerId" in opened)) return redirect(request, "/?telegram=errore");
  const player = await getPlayer(opened.playerId);
  if (!player) return redirect(request, "/?telegram=errore");
  await refreshTelegramPhoto(opened.playerId, telegram.photoUrl).catch(() => undefined);
  return redirect(request, "/?telegram=ok", opened.setCookie);
}
