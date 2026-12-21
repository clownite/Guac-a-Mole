import { SAMPLE_BOARD } from "@/lib/data";
import { leaderboard } from "@/lib/game";
import { json } from "@/lib/http";
import { currentPlayer } from "@/lib/session";

export async function GET(request: Request) {
  const me = await currentPlayer(request);
  const live = await leaderboard();
  return json({
    live: live.map((row) => ({
      name: row.name,
      title: row.title,
      week: row.week_earned,
      you: Boolean(me && me.id === row.id),
      sample: false,
    })),
    sample: SAMPLE_BOARD.map((row) => ({ ...row, you: false, sample: true })),
  });
}
