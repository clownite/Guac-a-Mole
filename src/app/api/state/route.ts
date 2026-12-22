import { getPlayer, ledgerFor } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";
import { rememberSession } from "@/lib/session";
import { telegramUserFrom } from "@/lib/telegram";
import { isOwnerRequest } from "@/lib/owner";
import { refreshTelegramPhoto } from "@/lib/telegram-photo";

export async function GET(request: Request) {
  const auth = await requirePlayer(request);
  if (auth.error) return auth.error;
  const telegram = telegramUserFrom(request);
  await refreshTelegramPhoto(auth.player.id, telegram?.photoUrl).catch(() => undefined);
  const player = await getPlayer(auth.player.id);
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  const ledger = await ledgerFor(auth.player.id);
  const headers = new Headers();
  headers.set("set-cookie", await rememberSession(request, auth.player.id));
  return json({ player, ledger, owner: isOwnerRequest(request) }, 200, headers);
}
