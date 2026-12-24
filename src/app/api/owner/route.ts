import { creditByCode, creditPlayer } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";
import { setMaintenance, setMaintenanceMessage } from "@/lib/maintenance";
import { isOwnerRequest } from "@/lib/owner";
import { refuseCrossSite } from "@/lib/session";

export async function POST(request: Request) {
  if (refuseCrossSite(request)) return json({ error: "Richiesta non valida" }, 403);
  if (!isOwnerRequest(request)) return json({ error: "Solo il proprietario può farlo" }, 403);

  let body: { action?: unknown; code?: unknown; amount?: unknown; on?: unknown; message?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }

  if (body.action === "maintenance") {
    if (typeof body.on !== "boolean") return json({ error: "Richiesta non valida" }, 400);
    return json(await setMaintenance(body.on));
  }

  if (body.action === "message") {
    if (typeof body.message !== "string") return json({ error: "Scrivi il testo della manutenzione" }, 400);
    const saved = await setMaintenanceMessage(body.message);
    if (!saved) return json({ error: "Scrivi il testo della manutenzione" }, 400);
    return json(saved);
  }

  if (body.action === "credit") {
    const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 100000) {
      return json({ error: "Inserisci un numero di Guac da 1 a 100000" }, 400);
    }
    if (body.code === "me") {
      const auth = await requirePlayer(request, true);
      if (auth.error) return auth.error;
      const player = await creditPlayer(auth.player.id, amount, "Accredito");
      if (!player) return json({ error: "Giocatore non trovato" }, 404);
      return json({ player, credited: amount });
    }
    if (typeof body.code !== "string") return json({ error: "Inserisci il codice giocatore" }, 400);
    const result = await creditByCode(body.code, amount);
    if (result.error) return json({ error: result.error }, 404);
    return json(result);
  }

  return json({ error: "Richiesta non valida" }, 400);
}
