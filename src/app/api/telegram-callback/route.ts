import { getPlayer } from "@/lib/game";
import { openTelegramLogin } from "@/lib/session";
import { telegramLoginFrom } from "@/lib/telegram";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const fields: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    fields[key] = value;
  });
  const telegram = telegramLoginFrom(fields);
  if (!telegram) return new Response(null, { status: 303, headers: { location: "/?telegram=errore" } });

  const opened = await openTelegramLogin(request, telegram);
  if ("error" in opened || !("playerId" in opened)) {
    return new Response(null, { status: 303, headers: { location: "/?telegram=errore" } });
  }
  const player = await getPlayer(opened.playerId);
  if (!player) return new Response(null, { status: 303, headers: { location: "/?telegram=errore" } });

  const headers = new Headers({ location: "/?telegram=ok" });
  if (opened.setCookie) headers.set("set-cookie", opened.setCookie);
  return new Response(null, { status: 303, headers });
}
