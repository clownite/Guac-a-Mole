import { saveDeck } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let body: { cards?: unknown } = {};
  try {
    body = (await request.json()) as { cards?: unknown };
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await saveDeck(auth.player.id, body.cards);
  return json(result, result.error ? 400 : 200);
}
