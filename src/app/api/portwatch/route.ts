import { json } from "@/lib/http";
import { portwatchBoard } from "@/lib/portwatch";

export async function GET() {
  const board = await portwatchBoard();
  return json({ builds: board.builds, label: board.label, live: board.live });
}
