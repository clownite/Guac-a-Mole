import { answerWatchCheckpoint, startWatch, stopWatch, syncWatch } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let cardId = "";
  let sync = false;
  let stop = false;
  let token = "";
  let position = Number.NaN;
  let checkpoint = false;
  let answer = Number.NaN;
  try {
    const body = (await request.json()) as {
      cardId?: unknown;
      sync?: unknown;
      stop?: unknown;
      token?: unknown;
      position?: unknown;
      checkpoint?: unknown;
      answer?: unknown;
    };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    sync = body.sync === true;
    stop = body.stop === true;
    checkpoint = body.checkpoint === true;
    if (typeof body.token === "string") token = body.token.slice(0, 64);
    position = Number(body.position);
    answer = Number(body.answer);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  if (checkpoint) {
    const result = await answerWatchCheckpoint(auth.player.id, cardId, token, answer);
    return json(result, result.error ? 400 : 200);
  }
  if (stop) {
    const stopped = await stopWatch(auth.player.id, cardId, token);
    return json(stopped, stopped.error ? 400 : 200);
  }
  if (!sync) {
    const started = await startWatch(auth.player.id, cardId);
    return json(started, started.error ? 400 : 200);
  }
  const result = await syncWatch(auth.player.id, cardId, token, position);
  return json(result, result.error ? 400 : 200);
}
