import { getPlayer } from "@/lib/game";
import { json } from "@/lib/http";
import { openSession, refuseCrossSite } from "@/lib/session";
import { cleanName } from "@/lib/time";

export async function POST(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  let name = "Avocado";
  try {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name === "string") name = cleanName(body.name);
  } catch {
    name = "Avocado";
  }
  const opened = await openSession(request, name);
  const player = await getPlayer(opened.playerId);
  const headers = new Headers();
  if (opened.setCookie) headers.set("set-cookie", opened.setCookie);
  return json({ player }, 200, headers);
}
