import { getPlayer } from "@/lib/game";
import { json } from "@/lib/http";
import { maintenanceBlocks } from "@/lib/maintenance";
import { recoverPlayer, refuseCrossSite } from "@/lib/session";

export async function POST(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  const blocked = await maintenanceBlocks(request);
  if (blocked) return json({ error: blocked.message, maintenance: true, message: blocked.message }, 503);
  let code = "";
  try {
    const body = (await request.json()) as { code?: unknown };
    if (typeof body.code === "string") code = body.code;
  } catch {
    return json({ error: "Codice non valido" }, 400);
  }
  const opened = await recoverPlayer(request, code);
  if ("error" in opened) return json({ error: opened.error }, opened.status);
  if (!("playerId" in opened)) return json({ error: "Codice non valido" }, 400);
  const player = await getPlayer(opened.playerId);
  const headers = new Headers();
  if (opened.setCookie) headers.set("set-cookie", opened.setCookie);
  return json({ player }, 200, headers);
}
