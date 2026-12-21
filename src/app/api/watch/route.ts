import { reportWatch, startWatch } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let cardId = "";
  let heartbeat = false;
  let token = "";
  try {
    const body = (await request.json()) as { cardId?: unknown; heartbeat?: unknown; token?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    heartbeat = body.heartbeat === true;
    if (typeof body.token === "string") token = body.token.slice(0, 64);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  if (!heartbeat) {
    const started = await startWatch(auth.player.id, cardId);
    return json(started, started.error ? 400 : 200);
  }
  const result = await reportWatch(auth.player.id, cardId, token);
  return json(result, result.error ? 400 : 200);
}
