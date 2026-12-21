import { getPlayer } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";
import { unlinkTelegram } from "@/lib/session";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  await unlinkTelegram(auth.player.id);
  const player = await getPlayer(auth.player.id);
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  return json({ player });
}
