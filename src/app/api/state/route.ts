import { getPlayer, ledgerFor } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";

export async function GET(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  const player = await getPlayer(id);
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  const ledger = await ledgerFor(id);
  return json({ player, ledger });
}
