import { cardLeaderboard, frameOf, inkOf, leaderboard, leaderboardPlayer, touchWeek } from "@/lib/game";
import { json } from "@/lib/http";
import { maintenanceBlocks } from "@/lib/maintenance";
import { currentPlayer } from "@/lib/session";
import { telegramUserFrom } from "@/lib/telegram";
import { refreshBoardPhotos, refreshTelegramPhoto } from "@/lib/telegram-photo";

function photoOf(row: { id: string; has_photo: boolean; photo_at: Date | string | null }) {
  if (!row.has_photo) return null;
  const stamp = row.photo_at instanceof Date ? row.photo_at.getTime() : Date.parse(String(row.photo_at ?? ""));
  const version = Number.isFinite(stamp) ? stamp : 0;
  return `/api/avatar/${row.id}?v=${version}`;
}

export async function GET(request: Request) {
  const blocked = await maintenanceBlocks(request);
  if (blocked) return json({ error: blocked.message, maintenance: true, message: blocked.message }, 503);
  const me = await currentPlayer(request);
  if (me) await touchWeek(me.id);
  const [live, collection] = await Promise.all([leaderboard(), cardLeaderboard()]);
  if (me) {
    const telegram = telegramUserFrom(request);
    await refreshTelegramPhoto(me.id, telegram?.photoUrl).catch(() => undefined);
    await refreshBoardPhotos([...live, ...collection].map((row) => row.id)).catch(() => undefined);
  }
  const [freshLive, freshCollection] = await Promise.all([leaderboard(), cardLeaderboard()]);
  if (me && !freshLive.some((row) => row.id === me.id)) {
    const self = await leaderboardPlayer(me.id);
    if (self) freshLive.push(self);
  }
  return json({
    live: freshLive.map((row) => ({
      id: row.id,
      name: row.name,
      frame: frameOf(row.cosmetics, row.equipped_frame),
      ink: inkOf(row.cosmetics, row.equipped_ink),
      week: row.week_earned,
      photo: photoOf(row),
      you: Boolean(me && me.id === row.id),
    })),
    collection: freshCollection.map((row) => ({
      id: row.id,
      name: row.name,
      frame: frameOf(row.cosmetics, row.equipped_frame),
      ink: inkOf(row.cosmetics, row.equipped_ink),
      cards: row.cards,
      photo: photoOf(row),
      you: Boolean(me && me.id === row.id),
    })),
  });
}
