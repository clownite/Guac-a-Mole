import { buyItem } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";

export async function POST(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  let itemId = "";
  try {
    const body = (await request.json()) as { itemId?: unknown };
    if (typeof body.itemId === "string") itemId = body.itemId.slice(0, 40);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await buyItem(id, itemId);
  return json(result, result.error ? 409 : 200);
}
