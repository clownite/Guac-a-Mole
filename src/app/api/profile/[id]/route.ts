import { publicProfile } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";

function photoOf(row: { id: string; hasPhoto: boolean; photoAt: Date | string | null }) {
  if (!row.hasPhoto) return null;
  const stamp = row.photoAt instanceof Date ? row.photoAt.getTime() : Date.parse(String(row.photoAt ?? ""));
  const version = Number.isFinite(stamp) ? stamp : 0;
  return `/api/avatar/${row.id}?v=${version}`;
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlayer(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const profile = await publicProfile(id);
  if (!profile) return json({ error: "Profilo non trovato" }, 404);
  return json({
    profile: {
      id: profile.id,
      name: profile.name,
      title: profile.title,
      createdAt: profile.createdAt,
      cards: profile.cards,
      deck: profile.deck,
      photo: photoOf(profile),
    },
  });
}
