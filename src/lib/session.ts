import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getIdentity } from "../../cursor/identity";
import { sql, sqlTransaction } from "./db";
import { telegramUserFrom } from "./telegram";
import { cleanName, romeWeek } from "./time";

const COOKIE = "guacha_session";
const TELEGRAM_STATE_COOKIE = "guacha_tg_state";
const BROWSER_COOKIE = "guacha_browser";
const SESSION_DAYS = 30;
const COOKIE_MAX_AGE = 60 * 60 * 24 * SESSION_DAYS;
const TELEGRAM_STATE_MAX_AGE = 60 * 10;
const RECOVERY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const scryptAsync = promisify(scrypt);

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

function cookieSecure(request: Request) {
  return new URL(request.url).protocol === "https:" || process.env.NODE_ENV === "production";
}

function cookieHeader(token: string, request: Request) {
  const secure = cookieSecure(request);
  const crossSite = Boolean(request.headers.get("x-telegram-init-data")?.trim()) && secure;
  const sameSite = crossSite ? "None" : "Lax";
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=${sameSite}; Max-Age=${COOKIE_MAX_AGE}${secure ? "; Secure" : ""}`;
}

function readNamedCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [cookieName, ...rest] = part.trim().split("=");
    if (cookieName === name) return rest.join("=").trim() || null;
  }
  return null;
}

function browserCookieHeader(token: string, request: Request) {
  const secure = cookieSecure(request);
  return `${BROWSER_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}${secure ? "; Secure" : ""}`;
}

function readBrowserToken(request: Request) {
  const value = readNamedCookie(request, BROWSER_COOKIE) ?? "";
  return /^[A-Za-z0-9_-]{20,64}$/.test(value) ? value : null;
}

export async function issueTelegramLoginState(request: Request) {
  if (!(await allowAttempt(request, "telegram", 10))) return null;
  const state = randomBytes(24).toString("base64url");
  let browser = readBrowserToken(request);
  const cookies: string[] = [];
  if (!browser) {
    browser = randomBytes(24).toString("base64url");
    cookies.push(browserCookieHeader(browser, request));
  }
  const browserHash = hashToken(browser);
  await sql("delete from telegram_login_states where expires_at <= now() or browser_hash = $1", [browserHash]);
  await sql(
    `insert into telegram_login_states (state_hash, browser_hash, expires_at)
     values ($1, $2, now() + interval '10 minutes')`,
    [hashToken(state), browserHash],
  );
  const secure = cookieSecure(request);
  cookies.push(
    `${TELEGRAM_STATE_COOKIE}=${state}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${TELEGRAM_STATE_MAX_AGE}${secure ? "; Secure" : ""}`,
  );
  return { state, cookies };
}

export function clearTelegramLoginState(request: Request) {
  const secure = cookieSecure(request);
  return `${TELEGRAM_STATE_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

export async function telegramLoginStateMatches(request: Request, state: string) {
  const cookie = readNamedCookie(request, TELEGRAM_STATE_COOKIE) ?? "";
  const browser = readBrowserToken(request);
  if (!browser || !/^[A-Za-z0-9_-]{20,64}$/.test(state) || cookie.length !== state.length) return false;
  if (!timingSafeEqual(Buffer.from(cookie), Buffer.from(state))) return false;
  await sql("delete from telegram_login_states where expires_at <= now()");
  const rows = await sql<{ state_hash: string }>(
    `delete from telegram_login_states
     where state_hash = $1 and browser_hash = $2 and expires_at > now()
     returning state_hash`,
    [hashToken(state), hashToken(browser)],
  );
  return Boolean(rows[0]);
}

function publicGameName() {
  return `Avocado ${randomBytes(2).toString("hex").toUpperCase()}`;
}

function telegramGameName(raw?: string) {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 64);
}

function autoGameName(name: string) {
  return name === "Avocado" || /^Avocado [0-9A-F]{4}$/.test(name);
}

async function adoptTelegramName(playerId: string, telegramName?: string) {
  const next = telegramGameName(telegramName);
  if (!next) return;
  const rows = await sql<{ name: string }>("select name from players where id = $1", [playerId]);
  const current = rows[0]?.name ?? "";
  if (!autoGameName(current) || current === next) return;
  await sql("update players set name = $2 where id = $1", [playerId, next]);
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
  const rows = await sql<{ id: string; telegram_disconnected: boolean }>(
    `select id, telegram_disconnected from players
     where session_hash = $1 and session_expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

async function linkTelegram(playerId: string, telegramId: string) {
  await sql(
    "update players set telegram_id = $2, telegram_disconnected = false where id = $1 and telegram_id is null",
    [playerId, telegramId],
  );
}

export async function unlinkTelegram(playerId: string) {
  await sql(
    "update players set telegram_id = null, telegram_disconnected = true, telegram_photo = null, telegram_photo_type = null, telegram_photo_at = null where id = $1",
    [playerId],
  );
}

export async function relinkTelegram(request: Request): Promise<OpenSessionResult> {
  const telegram = telegramUserFrom(request);
  if (!telegram) return { error: "Apri Guacha League da Telegram per ricollegare il profilo", status: 401 };
  const current = await currentPlayer(request);
  if (!current) return { error: "Sessione mancante", status: 401 };

  const existing = await findByTelegram(telegram.id);
  if (existing && existing.id !== current.id) {
    return { playerId: existing.id, setCookie: await rememberSession(request, existing.id) };
  }

  const rows = await sql<{ telegram_id: string | null; telegram_disconnected: boolean }>(
    "select telegram_id, telegram_disconnected from players where id = $1",
    [current.id],
  );
  const currentLink = rows[0];
  if (currentLink?.telegram_id && currentLink.telegram_id !== telegram.id && !currentLink.telegram_disconnected) {
    return { error: "Questo profilo è già collegato a un altro Telegram", status: 409 };
  }

  const updated = await sql<{ id: string }>(
    `update players
     set telegram_id = $2, telegram_disconnected = false
     where id = $1
       and (telegram_id is null or telegram_disconnected = true or telegram_id = $2)
     returning id`,
    [current.id, telegram.id],
  );
  if (!updated[0]) return { error: "Questo profilo è già collegato a un altro Telegram", status: 409 };
  return { playerId: current.id, setCookie: await rememberSession(request, current.id) };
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
  await sql(
    `update players
     set session_hash = $2, session_expires_at = now() + ($3 * interval '1 day')
     where id = $1`,
    [playerId, hashToken(fresh), SESSION_DAYS],
  );
  return cookieHeader(fresh, request);
}

export async function rememberSession(request: Request, playerId: string) {
  const token = readCookie(request);
  if (token) {
    const existing = await findBySession(token);
    if (existing?.id === playerId) {
      await sql(
        `update players
         set session_expires_at = now() + ($3 * interval '1 day')
         where id = $1
           and session_hash = $2
           and session_expires_at > now()
           and session_expires_at < now() + (($3 - 1) * interval '1 day')`,
        [playerId, hashToken(token), SESSION_DAYS],
      );
      return cookieHeader(token, request);
    }
  }
  return issueCookie(playerId, request);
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

async function allowAttemptKey(key: string, kind: "new" | "recover" | "telegram" | "share", perKey: number) {
  return sqlTransaction(async (query) => {
    await query("select pg_advisory_xact_lock(hashtext($1), hashtext($2))", [kind, key]);
    await query("delete from session_attempts where created_at < now() - interval '2 hours'");
    const recent = await query<{ hits: number; fresh: boolean }>(
      `select hits, created_at > now() - interval '1 hour' as fresh
       from session_attempts
       where kind = $1 and ip_hash = $2`,
      [kind, key],
    );
    const current = recent[0];
    if (current?.fresh && Number(current.hits) >= perKey) return false;
    await query(
      `insert into session_attempts (ip_hash, kind, hits)
       values ($1, $2, 1)
       on conflict (ip_hash, kind) do update
       set hits = case
             when session_attempts.created_at < now() - interval '1 hour' then 1
             else session_attempts.hits + 1
           end,
           created_at = case
             when session_attempts.created_at < now() - interval '1 hour' then now()
             else session_attempts.created_at
           end`,
      [key, kind],
    );
    return true;
  });
}

async function allowAttempt(request: Request, kind: "new" | "recover" | "telegram", perKey: number) {
  return allowAttemptKey(clientKey(request), kind, perKey);
}

export async function allowShare(playerId: string) {
  const key = createHash("sha256").update(`share:${playerId}`).digest("hex");
  return allowAttemptKey(key, "share", 6);
}

async function allowNewPlayer(request: Request) {
  return allowAttempt(request, "new", 8);
}

async function allowRecovery(request: Request) {
  return allowAttempt(request, "recover", 5);
}

function normalizeRecovery(code: string) {
  return code
    .toUpperCase()
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0")
    .replace(/[^A-Z0-9]/g, "");
}

function legacyRecoveryHash(code: string) {
  return createHash("sha256").update(code.replace(/[^A-Za-z0-9]/g, "").toUpperCase()).digest("hex");
}

function lookupRecovery(code: string) {
  return createHash("sha256").update(`lookup:${normalizeRecovery(code)}`).digest("hex");
}

async function hashRecovery(code: string, salt: string) {
  const key = (await scryptAsync(normalizeRecovery(code), salt, 32)) as Buffer;
  return key.toString("hex");
}

function safeEqualHex(left: string, right: string) {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

export function freshRecoveryCode() {
  const bytes = randomBytes(16);
  let raw = "";
  for (const byte of bytes) raw += RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length];
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12)}`;
}

async function storeRecovery(playerId: string, code: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await hashRecovery(code, salt);
  await sql(
    "update players set recovery_hash = $2, recovery_salt = $3, recovery_lookup = $4 where id = $1",
    [playerId, hash, salt, lookupRecovery(code)],
  );
}

export async function ensureRecoveryCode(playerId: string): Promise<string | null> {
  const rows = await sql<{ recovery_hash: string | null }>("select recovery_hash from players where id = $1", [playerId]);
  if (rows[0]?.recovery_hash) return null;
  const code = freshRecoveryCode();
  const salt = randomBytes(16).toString("hex");
  const hash = await hashRecovery(code, salt);
  const updated = await sql<{ id: string }>(
    `update players
     set recovery_hash = $2, recovery_salt = $3, recovery_lookup = $4
     where id = $1 and recovery_hash is null
     returning id`,
    [playerId, hash, salt, lookupRecovery(code)],
  );
  return updated[0] ? code : null;
}

export async function rotateRecoveryCode(playerId: string): Promise<string> {
  const code = freshRecoveryCode();
  await storeRecovery(playerId, code);
  return code;
}

async function findRecoveryPlayer(code: string) {
  const normalized = normalizeRecovery(code);
  if (normalized.length !== 8 && normalized.length !== 16) return null;

  const modern = await sql<{ id: string; recovery_hash: string; recovery_salt: string }>(
    "select id, recovery_hash, recovery_salt from players where recovery_lookup = $1",
    [lookupRecovery(code)],
  );
  if (modern[0]?.recovery_salt && modern[0].recovery_hash) {
    const hashed = await hashRecovery(code, modern[0].recovery_salt);
    return safeEqualHex(hashed, modern[0].recovery_hash) ? { id: modern[0].id } : null;
  }

  const legacy = legacyRecoveryHash(code);
  const old = await sql<{ id: string; recovery_hash: string }>(
    "select id, recovery_hash from players where recovery_hash = $1 and recovery_salt is null",
    [legacy],
  );
  if (!old[0] || !safeEqualHex(old[0].recovery_hash, legacy)) {
    await hashRecovery(code, "00".repeat(16));
    return null;
  }
  await storeRecovery(old[0].id, code);
  return { id: old[0].id };
}

export async function recoverPlayer(request: Request, code: string): Promise<OpenSessionResult> {
  if (!(await allowRecovery(request))) return { error: "Troppi tentativi. Riprova tra poco.", status: 429 };
  const found = await findRecoveryPlayer(code);
  if (!found) return { error: "Codice non valido", status: 404 };
  return { playerId: found.id, setCookie: await issueCookie(found.id, request) };
}

export type OpenSessionResult =
  | { playerId: string; setCookie?: string }
  | { needsName: true }
  | { error: string; status: number };

export async function openTelegramLogin(request: Request, telegram: { id: string; name?: string }): Promise<OpenSessionResult> {
  const existing = await findByTelegram(telegram.id);
  if (existing) {
    await adoptTelegramName(existing.id, telegram.name);
    return { playerId: existing.id, setCookie: await rememberSession(request, existing.id) };
  }

  const token = readCookie(request);
  if (token) {
    const cookiePlayer = await findBySession(token);
    if (cookiePlayer) {
      await linkTelegram(cookiePlayer.id, telegram.id);
      const linked = await findByTelegram(telegram.id);
      if (linked) {
        await adoptTelegramName(linked.id, telegram.name);
        return { playerId: linked.id, setCookie: await rememberSession(request, linked.id) };
      }
    }
  }

  if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
  const id = randomUUID();
  await sql(
    "insert into players (id, name, guac, week_key, week_earned, telegram_id) values ($1, $2, 40, $3, 40, $4)",
    [id, telegramGameName(telegram.name) || "Avocado", romeWeek(), telegram.id],
  );
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
  return { playerId: id, setCookie: await issueCookie(id, request) };
}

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
    if (existing) {
      await adoptTelegramName(existing.id, telegram.name);
      return { playerId: existing.id, setCookie: await rememberSession(request, existing.id) };
    }
    const token = readCookie(request);
    if (token) {
      const cookiePlayer = await findBySession(token);
      if (cookiePlayer?.telegram_disconnected) {
        return { playerId: cookiePlayer.id, setCookie: await rememberSession(request, cookiePlayer.id) };
      }
      if (cookiePlayer) {
        await linkTelegram(cookiePlayer.id, telegram.id);
        const linked = await findByTelegram(telegram.id);
        if (linked) {
          await adoptTelegramName(linked.id, telegram.name);
          return { playerId: linked.id, setCookie: await rememberSession(request, linked.id) };
        }
      }
    }
    if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
    const id = randomUUID();
    await sql(
      "insert into players (id, name, guac, week_key, week_earned, telegram_id) values ($1, $2, 40, $3, 40, $4)",
      [id, telegramGameName(telegram.name) || "Avocado", romeWeek(), telegram.id],
    );
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
    return { playerId: id, setCookie: await issueCookie(id, request) };
  }

  const key = await identityKey(request);
  if (key) {
    const existing = await findByIdentity(key);
    if (existing) {
      if (chosen.length >= 2) await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id, setCookie: await rememberSession(request, existing.id) };
    }
    if (!(await allowNewPlayer(request))) return { error: "Troppi accessi nuovi. Riprova tra poco.", status: 429 };
    const id = randomUUID();
    await sql(
      "insert into players (id, name, guac, week_key, week_earned, identity_sub) values ($1, $2, 40, $3, 40, $4)",
      [id, chosen.length >= 2 ? clean : publicGameName(), romeWeek(), key],
    );
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
    return { playerId: id, setCookie: await rememberSession(request, id) };
  }

  const token = readCookie(request);
  if (token) {
    const existing = await findBySession(token);
    if (existing) {
      if (chosen.length >= 2) await sql("update players set name = $2 where id = $1", [existing.id, clean]);
      return { playerId: existing.id, setCookie: await rememberSession(request, existing.id) };
    }
  }

  return { needsName: true };
}
