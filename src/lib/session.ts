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

function clientKey(request: Request) {
  const telegram = telegramUserFrom(request);
  if (telegram) return createHash("sha256").update(`tg:${telegram.id}`).digest("hex");
  const hops = (request.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  const ip = hops.at(-1) || request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(`ip:${ip}`).digest("hex");
}

async function allowNewPlayer(request: Request) {
  const key = clientKey(request);
  await sql("delete from session_attempts where created_at < now() - interval '2 hours'");
  const recent = await sql<{ n: string }>(
    "select count(*)::text as n from session_attempts where ip_hash = $1 and created_at > now() - interval '1 hour'",
    [key],
  );
  const global = await sql<{ n: string }>(
    "select count(*)::text as n from session_attempts where created_at > now() - interval '1 hour'",
  );
  if (Number(recent[0]?.n ?? 0) >= 8 || Number(global[0]?.n ?? 0) >= 300) return false;
  await sql("insert into session_attempts (ip_hash) values ($1)", [key]);
  return true;
}

export function hashRecovery(code: string) {
  return createHash("sha256").update(code.replace(/[^A-Za-z0-9]/g, "").toUpperCase()).digest("hex");
}

export function freshRecoveryCode() {
  const raw = randomBytes(4).toString("hex").toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export async function ensureRecoveryCode(playerId: string): Promise<string | null> {
  const rows = await sql<{ recovery_hash: string | null }>("select recovery_hash from players where id = $1", [playerId]);
  if (rows[0]?.recovery_hash) return null;
  const code = freshRecoveryCode();
  const updated = await sql<{ id: string }>(
    "update players set recovery_hash = $2 where id = $1 and recovery_hash is null returning id",
    [playerId, hashRecovery(code)],
  );
  return updated[0] ? code : null;
}

export async function rotateRecoveryCode(playerId: string): Promise<string> {
  const code = freshRecoveryCode();
  await sql("update players set recovery_hash = $2 where id = $1", [playerId, hashRecovery(code)]);
  return code;
}

export async function recoverPlayer(request: Request, code: string): Promise<OpenSessionResult> {
  if (!(await allowNewPlayer(request))) return { error: "Troppi tentativi. Riprova tra poco.", status: 429 };
  const hash = hashRecovery(code);
  if (hashRecovery("") === hash || code.replace(/[^A-Za-z0-9]/g, "").length < 8) {
    return { error: "Codice non valido", status: 400 };
  }
  const rows = await sql<{ id: string }>("select id from players where recovery_hash = $1", [hash]);
  if (!rows[0]) return { error: "Codice non valido", status: 404 };
  return { playerId: rows[0].id, setCookie: await issueCookie(rows[0].id, request) };
}

export type OpenSessionResult =
  | { playerId: string; setCookie?: string }
  | { needsName: true }
  | { error: string; status: number };

export async function openSession(request: Request, name: string): Promise<OpenSessionResult> {
  const initData = request.headers.get("x-telegram-init-data")?.trim() ?? "";
  if (initData && !(process.env.BOT_TOKEN?.trim())) {
    return { error: "Accesso Telegram non ancora attivo", status: 503 };
  }
  const telegram = telegramUserFrom(request);
  if (initData && !telegram) return { error: "Accesso Telegram non valido", status: 401 };

  const chosen = name.replace(/\s+/g, " ").trim();
  const clean = cleanName(name);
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
    if (chosen.length < 2) return { needsName: true };
    if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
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
      if (chosen.length >= 2) await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id };
    }
    if (chosen.length < 2) return { needsName: true };
    if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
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
      if (chosen.length >= 2) await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id };
    }
  }

  if (chosen.length < 2) return { needsName: true };
  if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
  const id = randomUUID();
  const fresh = randomBytes(32).toString("base64url");
  await sql(
    "insert into players (id, name, guac, week_key, week_earned, session_hash) values ($1, $2, 40, $3, 40, $4)",
    [id, clean, romeWeek(), hashToken(fresh)],
  );
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
  return { playerId: id, setCookie: cookieHeader(fresh, request) };
}
