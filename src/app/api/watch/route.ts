import { reportWatch, startWatch } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let cardId = "";
  let heartbeat = false;
  try {
    const body = (await request.json()) as { cardId?: unknown; seconds?: unknown; heartbeat?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    heartbeat = body.heartbeat === true || typeof body.seconds === "number";
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  if (!heartbeat) {
    const started = await startWatch(auth.player.id, cardId);
    return json(started, started.error ? 400 : 200);
  }
  const result = await reportWatch(auth.player.id, cardId);
  return json(result, result.error ? 400 : 200);
}
