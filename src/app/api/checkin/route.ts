import { checkIn } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";

export async function POST(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  const result = await checkIn(id);
  if (result.error && !result.player) return json({ error: result.error }, 404);
  return json(result, result.error ? 409 : 200);
}
