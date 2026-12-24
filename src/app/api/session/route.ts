import { getPlayer } from "@/lib/game";
import { json } from "@/lib/http";
import { maintenanceBlocks } from "@/lib/maintenance";
import { isOwnerRequest } from "@/lib/owner";
import { openSession, refuseCrossSite } from "@/lib/session";

export async function POST(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  const blocked = await maintenanceBlocks(request);
  if (blocked) return json({ error: blocked.message, maintenance: true, message: blocked.message }, 503);
  let name = "";
  try {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name === "string") name = body.name;
  } catch {
    name = "";
  }
  const opened = await openSession(request, name);
  if ("needsName" in opened) return json({ needsName: true });
  if ("error" in opened) return json({ error: opened.error }, opened.status);
  const player = await getPlayer(opened.playerId);
  const headers = new Headers();
  if (opened.setCookie) headers.set("set-cookie", opened.setCookie);
  return json({ player, owner: isOwnerRequest(request) }, 200, headers);
}
