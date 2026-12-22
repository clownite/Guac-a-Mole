import { cardLeaderboard, leaderboard } from "@/lib/game";
import { json } from "@/lib/http";
import { currentPlayer } from "@/lib/session";

export async function GET(request: Request) {
  const me = await currentPlayer(request);
  const [live, collection] = await Promise.all([leaderboard(), cardLeaderboard()]);
  return json({
    live: live.map((row) => ({
      name: row.name,
      title: row.title,
      week: row.week_earned,
      you: Boolean(me && me.id === row.id),
    })),
    collection: collection.map((row) => ({
      name: row.name,
      title: row.title,
      cards: row.cards,
      you: Boolean(me && me.id === row.id),
    })),
  });
}
