import { sql } from "@/lib/db";

export function imageBytes(image: unknown) {
  if (!image) return null;
  if (Buffer.isBuffer(image)) return image;
  if (image instanceof Uint8Array) return Buffer.from(image);
  if (typeof image === "string") {
    const hex = image.startsWith("\\x") ? image.slice(2) : "";
    if (hex && /^[0-9a-fA-F]+$/.test(hex) && hex.length % 2 === 0) return Buffer.from(hex, "hex");
  }
  return null;
}

export function isJpeg(bytes: Buffer | null): bytes is Buffer {
  return Boolean(bytes && bytes.length >= 32 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9);
}

export function jpegResponse(bytes: Buffer, headOnly: boolean) {
  const body = new Blob([Uint8Array.from(bytes)], { type: "image/jpeg" });
  return new Response(headOnly ? null : body, {
    headers: {
      "content-type": "image/jpeg",
      "content-length": String(bytes.length),
      "content-disposition": "inline; filename=\"carta.jpg\"",
      "accept-ranges": "none",
      "cache-control": "public, max-age=300",
    },
  });
}

export async function readShareImage(id: string, kind: "card" | "thumb") {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(id)) return null;
  await sql("delete from card_shares where created_at < now() - ($1 * interval '1 hour')", [2]);
  const rows = await sql<{ image: unknown; thumb: unknown }>(
    "select image, thumb from card_shares where id = $1 and created_at > now() - ($2 * interval '1 hour')",
    [id, 2],
  );
  const row = rows[0];
  if (!row) return null;
  const chosen = kind === "thumb" ? imageBytes(row.thumb) ?? imageBytes(row.image) : imageBytes(row.image);
  return isJpeg(chosen) ? chosen : null;
}
