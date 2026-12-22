import { jpegResponse, readShareImage } from "@/lib/share-image";

async function serve(id: string, headOnly: boolean) {
  const bytes = await readShareImage(id, "card");
  if (!bytes) return new Response("Not found", { status: 404 });
  return jpegResponse(bytes, headOnly);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return serve(id, false);
}

export async function HEAD(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return serve(id, true);
}
