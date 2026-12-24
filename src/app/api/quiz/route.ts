import { json, requirePlayer } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  return json({ error: "Il quiz del giorno non c'è più" }, 410);
}
