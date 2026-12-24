import { json, requirePlayer } from "@/lib/http";
import { rotateRecoveryCode } from "@/lib/session";

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;
  const recoveryCode = await rotateRecoveryCode(auth.player.id);
  return json({ recoveryCode });
}
