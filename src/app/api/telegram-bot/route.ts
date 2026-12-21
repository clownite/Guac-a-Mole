import { json } from "@/lib/http";
import { telegramBotUsername } from "@/lib/telegram";

export async function GET() {
  if (!(process.env.BOT_TOKEN?.trim())) return json({ error: "Accesso Telegram non ancora attivo" }, 503);
  const username = await telegramBotUsername();
  if (!username) return json({ error: "Non riesco a leggere il bot Telegram" }, 503);
  return json({ username });
}
