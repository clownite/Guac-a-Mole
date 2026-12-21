import { SAMPLE_BOARD } from "@/lib/data";
import { leaderboard } from "@/lib/game";
import { json } from "@/lib/http";

export async function GET() {
  const live = await leaderboard();
  return json({
    live: live.map((row) => ({ id: row.id, name: row.name, title: row.title, week: row.week_earned, sample: false })),
    sample: SAMPLE_BOARD.map((row) => ({ ...row, sample: true })),
  });
}
