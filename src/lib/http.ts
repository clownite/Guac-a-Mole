import { cleanPlayerId } from "./time";

export function playerIdFrom(request: Request): string | null {
  return cleanPlayerId(request.headers.get("x-guacha-player"));
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}
