import { unlockCard } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let cardId = "";
  let answers: number[] = [];
  try {
    const body = (await request.json()) as { cardId?: unknown; answers?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    if (Array.isArray(body.answers)) answers = body.answers.map((value) => Number(value));
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await unlockCard(auth.player.id, cardId, answers);
  return json(result, result.error ? 409 : 200);
}
