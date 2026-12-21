import { buyItem } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  let itemId = "";
  try {
    const body = (await request.json()) as { itemId?: unknown };
    if (typeof body.itemId === "string") itemId = body.itemId.slice(0, 40);
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const result = await buyItem(auth.player.id, itemId);
  return json(result, result.error ? 409 : 200);
}
