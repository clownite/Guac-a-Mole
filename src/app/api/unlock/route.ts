import { unlockCard } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let cardId = "";
  let answers: number[] = [];
  let token = "";
  try {
    const body = (await request.json()) as { cardId?: unknown; answers?: unknown; token?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    if (Array.isArray(body.answers)) answers = body.answers.map((value) => Number(value));
    if (typeof body.token === "string") token = body.token.slice(0, 64);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await unlockCard(auth.player.id, cardId, answers, token);
  return json(result, result.error ? 409 : 200);
}
