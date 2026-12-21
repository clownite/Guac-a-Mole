import { createHmac, timingSafeEqual } from "node:crypto";

export type TelegramUser = { id: string; name: string };

export function telegramUserFrom(request: Request): TelegramUser | null {
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  const initData = request.headers.get("x-telegram-init-data")?.trim() ?? "";
  if (!token || !initData || initData.length > 4096) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash") ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hash)) return null;
  params.delete("hash");

  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const computed = createHmac("sha256", secret).update(dataCheck).digest("hex");
  const left = Buffer.from(computed, "hex");
  const right = Buffer.from(hash, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;

  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;

  try {
    const user = JSON.parse(params.get("user") ?? "") as { id?: unknown; first_name?: unknown };
    if (typeof user.id !== "number" && typeof user.id !== "string") return null;
    const name = typeof user.first_name === "string" ? user.first_name : "Avocado";
    return { id: String(user.id), name };
  } catch {
    return null;
  }
}
