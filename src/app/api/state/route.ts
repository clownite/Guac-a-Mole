import { getPlayer, ledgerFor } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function GET(request: Request) {
  const auth = await requirePlayer(request);
  if (auth.error) return auth.error;
  const player = await getPlayer(auth.player.id);
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  const ledger = await ledgerFor(auth.player.id);
  return json({ player, ledger });
}
