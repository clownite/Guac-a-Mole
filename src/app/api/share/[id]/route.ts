import { sql } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(id)) return new Response("Not found", { status: 404 });
  const rows = await sql<{ image: Uint8Array | Buffer }>(
    "select image from card_shares where id = $1 and created_at > now() - interval '1 day'",
    [id],
  );
  const image = rows[0]?.image;
  if (!image) return new Response("Not found", { status: 404 });
  const bytes = Uint8Array.from(image);
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=300",
    },
  });
}
