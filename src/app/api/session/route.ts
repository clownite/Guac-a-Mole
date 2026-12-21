import { ensurePlayer } from "@/lib/game";
import { json, playerIdFrom } from "@/lib/http";
import { cleanName } from "@/lib/time";

export async function POST(request: Request) {
  const id = playerIdFrom(request);
  if (!id) return json({ error: "Giocatore non valido" }, 400);
  let name = "Avocado";
  try {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name === "string") name = cleanName(body.name);
  } catch {
    name = "Avocado";
  }
  const player = await ensurePlayer(id, name);
  return json({ player });
}
