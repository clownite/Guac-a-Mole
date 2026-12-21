import { placePrediction } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";

export async function POST(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  let buildId = "";
  try {
    const body = (await request.json()) as { buildId?: unknown };
    if (typeof body.buildId === "string") buildId = body.buildId;
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await placePrediction(id, buildId);
  return json(result, result.error ? 409 : 200);
}
