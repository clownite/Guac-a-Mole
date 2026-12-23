import { sql } from "@/lib/db";
import { readMaintenance } from "@/lib/maintenance";
import { requestIsOwner } from "@/lib/owner";
import { readTelegramPhoto } from "@/lib/telegram-photo";
import { currentPlayer } from "@/lib/session";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const maintenance = await readMaintenance();
  if (maintenance.on && !(await requestIsOwner(request))) return new Response("Not found", { status: 404 });
  const me = await currentPlayer(request);
  if (!me) return new Response("Not found", { status: 404 });
  const linked = await sql<{ telegram_id: string | null }>(
    "select telegram_id from players where id = $1",
    [me.id],
  );
  if (!linked[0]?.telegram_id) return new Response("Not found", { status: 404 });
  const { id } = await context.params;
  const photo = await readTelegramPhoto(id);
  if (!photo) return new Response("Not found", { status: 404 });
  const body = new Blob([Uint8Array.from(photo.bytes)], { type: photo.type });
  return new Response(body, {
    headers: {
      "content-type": photo.type,
      "content-length": String(photo.bytes.length),
      "cache-control": "private, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}
