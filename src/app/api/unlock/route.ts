import { unlockCard } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";

export async function POST(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  let cardId = "";
  try {
    const body = (await request.json()) as { cardId?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await unlockCard(id, cardId);
  return json(result, result.error ? 409 : 200);
}
