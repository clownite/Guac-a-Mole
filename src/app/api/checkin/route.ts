import { checkIn } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  const result = await checkIn(auth.player.id);
  if (result.error && !result.player) return json({ error: result.error }, 404);
  return json(result, result.error ? 409 : 200);
}
