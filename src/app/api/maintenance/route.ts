import { json } from "@/lib/http";
import { readMaintenance } from "@/lib/maintenance";
import { isOwnerRequest } from "@/lib/owner";

export async function GET(request: Request) {
  const state = await readMaintenance();
  return json({ ...state, owner: isOwnerRequest(request) });
}
