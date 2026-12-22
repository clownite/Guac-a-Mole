import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  return json({ error: "La sfida PortWatch non c'è più" }, 410);
}
