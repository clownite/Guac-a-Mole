import { finishRun, startRun } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let body: { action?: unknown; token?: unknown; inputs?: unknown; room?: unknown } = {};
  try {
    body = (await request.json()) as { action?: unknown; token?: unknown; inputs?: unknown; room?: unknown };
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  if (body.action === "start") {
    const room = Math.floor(Number(body.room));
    const result = await startRun(auth.player.id, room);
    return json(result, result.error ? 400 : 200);
  }
  if (body.action === "finish") {
    const token = typeof body.token === "string" ? body.token : "";
    const result = await finishRun(auth.player.id, token, body.inputs);
    if (result.error && result.score === 0 && !result.player) {
      return json(result, result.error === "Giocatore non trovato" ? 404 : 400);
    }
    return json(result, result.error ? 400 : 200);
  }
  return json({ error: "Richiesta non valida" }, 400);
}
