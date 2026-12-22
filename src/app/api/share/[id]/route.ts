import { sql } from "@/lib/db";

function imageBytes(image: unknown) {
  if (!image) return null;
  if (Buffer.isBuffer(image)) return image;
  if (image instanceof Uint8Array) return Buffer.from(image);
  if (typeof image === "string") {
    const hex = image.startsWith("\\x") ? image.slice(2) : "";
    if (hex && /^[0-9a-fA-F]+$/.test(hex) && hex.length % 2 === 0) return Buffer.from(hex, "hex");
  }
  return null;
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(id)) return new Response("Not found", { status: 404 });
  const rows = await sql<{ image: unknown }>(
    "select image from card_shares where id = $1 and created_at > now() - interval '1 day'",
    [id],
  );
  const bytes = imageBytes(rows[0]?.image);
  if (!bytes || bytes.length < 32 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    return new Response("Not found", { status: 404 });
  }

  const range = request.headers.get("range");
  const match = range ? /^bytes=(\d+)-(\d*)$/.exec(range) : null;
  if (match) {
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : bytes.length - 1;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= bytes.length) {
      return new Response(null, { status: 416, headers: { "content-range": `bytes */${bytes.length}` } });
    }
    const slice = bytes.subarray(start, Math.min(end, bytes.length - 1) + 1);
    return new Response(Uint8Array.from(slice), {
      status: 206,
      headers: {
        "content-type": "image/jpeg",
        "content-length": String(slice.length),
        "content-range": `bytes ${start}-${start + slice.length - 1}/${bytes.length}`,
        "accept-ranges": "bytes",
        "cache-control": "public, max-age=300",
      },
    });
  }

  return new Response(Uint8Array.from(bytes), {
    headers: {
      "content-type": "image/jpeg",
      "content-length": String(bytes.length),
      "accept-ranges": "bytes",
      "cache-control": "public, max-age=300",
    },
  });
}
