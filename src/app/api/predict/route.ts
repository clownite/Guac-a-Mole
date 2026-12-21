import { placePrediction } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let buildId = "";
  try {
    const body = (await request.json()) as { buildId?: unknown };
    if (typeof body.buildId === "string") buildId = body.buildId;
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await placePrediction(auth.player.id, buildId);
  return json(result, result.error ? 409 : 200);
}
