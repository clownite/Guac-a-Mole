import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getIdentity } from "../../cursor/identity";
import { sql } from "./db";
import { telegramUserFrom } from "./telegram";
import { cleanName, romeWeek } from "./time";

const COOKIE = "guacha_session";

export type SessionPlayer = { id: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function readCookie(request: Request): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE) {
      const value = rest.join("=").trim();
      return /^[A-Za-z0-9_-]{20,128}$/.test(value) ? value : null;
    }
  }
  return null;
}

function cookieHeader(token: string, request: Request) {
  const secure = new URL(request.url).protocol === "https:" || process.env.NODE_ENV === "production";
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000${secure ? "; Secure" : ""}`;
}

export function refuseCrossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return false;
  if (site) return true;
  const origin = request.headers.get("origin");
  return !origin || origin === "null";
}

async function identityKey(request: Request): Promise<string | null> {
  const identity = await getIdentity(request);
  if (!identity.verified) return null;
  const stage = "stage" in identity && typeof identity.stage === "string" ? identity.stage : "local";
  return `${stage}:${identity.sub}`;
}

async function findByIdentity(key: string) {
  const rows = await sql<{ id: string }>("select id from players where identity_sub = $1", [key]);
  return rows[0] ?? null;
}

async function findBySession(token: string) {
  const rows = await sql<{ id: string }>("select id from players where session_hash = $1", [hashToken(token)]);
  return rows[0] ?? null;
}

async function findByTelegram(telegramId: string) {
  const rows = await sql<{ id: string }>("select id from players where telegram_id = $1", [telegramId]);
  return rows[0] ?? null;
}

export async function currentPlayer(request: Request): Promise<SessionPlayer | null> {
  const telegram = telegramUserFrom(request);
  if (telegram) {
    const existing = await findByTelegram(telegram.id);
    if (existing) return existing;
  }
  const key = await identityKey(request);
  if (key) return findByIdentity(key);
  const token = readCookie(request);
  if (!token) return null;
  return findBySession(token);
}

async function issueCookie(playerId: string, request: Request) {
  const fresh = randomBytes(32).toString("base64url");
  await sql("update players set session_hash = $2 where id = $1", [playerId, hashToken(fresh)]);
  return cookieHeader(fresh, request);
}

export async function openSession(request: Request, name: string): Promise<{ playerId: string; setCookie?: string }> {
  const telegram = telegramUserFrom(request);
  const clean = cleanName(name || telegram?.name || "Avocado");
  if (telegram) {
    const existing = await findByTelegram(telegram.id);
    if (existing) return { playerId: existing.id, setCookie: await issueCookie(existing.id, request) };
    const token = readCookie(request);
    if (token) {
      const cookiePlayer = await findBySession(token);
      if (cookiePlayer) {
        await sql("update players set telegram_id = $2 where id = $1 and telegram_id is null", [cookiePlayer.id, telegram.id]);
        const linked = await findByTelegram(telegram.id);
        if (linked) return { playerId: linked.id, setCookie: await issueCookie(linked.id, request) };
      }
    }
    const id = randomUUID();
    await sql(
      "insert into players (id, name, guac, week_key, week_earned, telegram_id) values ($1, $2, 40, $3, 40, $4)",
      [id, clean, romeWeek(), telegram.id],
    );
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
    return { playerId: id, setCookie: await issueCookie(id, request) };
  }

  const key = await identityKey(request);
  if (key) {
    const existing = await findByIdentity(key);
    if (existing) {
      await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id };
    }
    const id = randomUUID();
    await sql(
      "insert into players (id, name, guac, week_key, week_earned, identity_sub) values ($1, $2, 40, $3, 40, $4)",
      [id, clean, romeWeek(), key],
    );
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
    return { playerId: id };
  }

  const token = readCookie(request);
  if (token) {
    const existing = await findBySession(token);
    if (existing) {
      await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id };
    }
  }

  const id = randomUUID();
  const fresh = randomBytes(32).toString("base64url");
  await sql(
    "insert into players (id, name, guac, week_key, week_earned, session_hash) values ($1, $2, 40, $3, 40, $4)",
    [id, clean, romeWeek(), hashToken(fresh)],
  );
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
  return { playerId: id, setCookie: cookieHeader(fresh, request) };
}
