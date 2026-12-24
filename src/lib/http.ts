import { maintenanceBlocks } from "./maintenance";
import { currentPlayer, refuseCrossSite } from "./session";

export function json(data: unknown, status = 200, extra?: HeadersInit) {
  const headers = new Headers(extra);
  headers.set("cache-control", "private, no-store");
  return Response.json(data, { status, headers });
}

export async function requirePlayer(request: Request, mutate = false) {
  if (mutate && refuseCrossSite(request)) {
    return { error: json({ error: "Richiesta non valida" }, 403) };
  }
  const blocked = await maintenanceBlocks(request);
  if (blocked) return { error: json({ error: blocked.message, maintenance: true, message: blocked.message }, 503) };
  const player = await currentPlayer(request);
  if (!player) return { error: json({ error: "Sessione mancante" }, 401) };
  return { player };
}
