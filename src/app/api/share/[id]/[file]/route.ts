import { jpegResponse, readShareImage } from "@/lib/share-image";

async function serve(id: string, file: string, headOnly: boolean) {
  if (file !== "card.jpg" && file !== "thumb.jpg") return new Response("Not found", { status: 404 });
  const bytes = await readShareImage(id, file === "thumb.jpg" ? "thumb" : "card");
  if (!bytes) return new Response("Not found", { status: 404 });
  return jpegResponse(bytes, headOnly);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await context.params;
  return serve(id, file, false);
}

export async function HEAD(_request: Request, context: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await context.params;
  return serve(id, file, true);
}
