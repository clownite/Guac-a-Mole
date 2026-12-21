import { submitChallenge } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let answers: number[] = [];
  try {
    const body = (await request.json()) as { answers?: unknown };
    if (Array.isArray(body.answers)) answers = body.answers.map((n) => Number(n));
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await submitChallenge(auth.player.id, answers);
  if (result.error && result.error !== "La sfida di oggi è già fatta") {
    return json(result, result.error === "Giocatore non trovato" ? 404 : 400);
  }
  return json(result, result.error ? 409 : 200);
}
