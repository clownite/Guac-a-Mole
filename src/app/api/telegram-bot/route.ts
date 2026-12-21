import { json } from "@/lib/http";
import { issueTelegramLoginState, refuseCrossSite } from "@/lib/session";
import { telegramBotUsername } from "@/lib/telegram";

export async function GET(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  if (!(process.env.BOT_TOKEN?.trim())) return json({ error: "Accesso Telegram non ancora attivo" }, 503);
  const username = await telegramBotUsername();
  if (!username) return json({ error: "Non riesco a leggere il bot Telegram" }, 503);
  const started = await issueTelegramLoginState(request);
  if (!started) return json({ error: "Troppi tentativi. Riprova tra poco." }, 429);
  const headers = new Headers();
  for (const cookie of started.cookies) headers.append("set-cookie", cookie);
  return json({ username, state: started.state }, 200, headers);
}
