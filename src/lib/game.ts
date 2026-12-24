import { randomBytes, timingSafeEqual } from "node:crypto";
import { cardSerial } from "./card-piece";
import { ALBUM_FRAME, ALBUM_TITLE, CARD_SETS, CARDS, DECK_SIZE, FRUIT_CARDS, SHOP, cardById, collectionTitle, ownedFrame, ownedInk } from "./data";
import { canonicalBuildId, portwatchBoard } from "./portwatch";
import { watchAnswersMatch, watchCheckpoint, watchCheckpointMatch, watchQuestions, type WatchQuestion } from "./watch-quiz";
import { sql } from "./db";
import { DAILY_PRIZE, DAILY_ROOM_ID, LAST_ROOM, LEVELS_PER_WORLD, cleanInputs, entryCost, guacForRun, lossCost, levelOf, simulateRoom, worldOf } from "./run";
import { romeToday, romeWeek } from "./time";
import { youtubeVideoIsPublic } from "./youtube";

export type PlayerRow = {
  id: string;
  name: string;
  guac: number;
  streak: number;
  last_checkin: string | null;
  quiz_day: string | null;
  challenge_day: string | null;
  predict_week: string | null;
  predict_build: string | null;
  predict_settled_week: string | null;
  cards: string[];
  watched_cards: string[];
  card_captures: unknown;
  created_at: string | Date;
  cosmetics: string[];
  title: string | null;
  week_key: string | null;
  week_earned: number;
  telegram_id: string | null;
  player_code: string | null;
  play_day: string | null;
  play_best: number;
  play_paid: number;
  play_cleared: number;
  play_door_coins: number;
  daily_run_day: string | null;
  equipped_frame: string | null;
  equipped_ink: string | null;
  favorite_deck: unknown;
};

export type CardCapture = {
  serial: string;
  capturedAt: string;
};

export type PublicPlayer = {
  name: string;
  guac: number;
  streak: number;
  checkedInToday: boolean;
  quizDone: boolean;
  challengeDone: boolean;
  prediction: string | null;
  cards: string[];
  watched: string[];
  captures: Record<string, CardCapture>;
  cosmetics: string[];
  title: string | null;
  weekEarned: number;
  today: string;
  week: string;
  telegramLinked: boolean;
  telegramId: string | null;
  playerCode: string | null;
  playBest: number;
  playPaid: number;
  playCleared: number;
  playDoorCoins: number;
  dailyRunDone: boolean;
  equippedFrame: string | null;
  equippedInk: string | null;
  createdAt: string;
  favoriteDeck: string[];
};

function asCards(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string");
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

function dateOnly(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toPublic(row: PlayerRow): PublicPlayer {
  const today = romeToday();
  const week = romeWeek();
  return {
    name: row.name,
    guac: row.guac,
    streak: row.streak,
    checkedInToday: dateOnly(row.last_checkin) === today,
    quizDone: dateOnly(row.quiz_day) === today,
    challengeDone: dateOnly(row.challenge_day) === today,
    prediction: row.predict_week === today ? row.predict_build : null,
    cards: asCards(row.cards),
    watched: asCards(row.watched_cards),
    captures: asCaptures(row.card_captures),
    cosmetics: asCards(row.cosmetics),
    title: row.title,
    weekEarned: row.week_key === week ? row.week_earned : 0,
    today,
    week,
    telegramLinked: Boolean(row.telegram_id),
    telegramId: row.telegram_id,
    playerCode: row.player_code,
    playBest: dateOnly(row.play_day) === today ? row.play_best : 0,
    playPaid: dateOnly(row.play_day) === today ? row.play_paid : 0,
    playCleared: Math.max(0, Math.min(LAST_ROOM, Number(row.play_cleared) || 0)),
    playDoorCoins: Math.max(0, Math.min(LEVELS_PER_WORLD, Number(row.play_door_coins) || 0)),
    dailyRunDone: dateOnly(row.daily_run_day) === today,
    equippedFrame: row.equipped_frame,
    equippedInk: row.equipped_ink,
    createdAt: new Date(row.created_at).toISOString(),
    favoriteDeck: asDeck(row.favorite_deck, asCards(row.cards)),
  };
}

function asDeck(value: unknown, owned: string[]) {
  const have = new Set(owned);
  const ids = asCards(value).filter((id) => have.has(id) && cardById(id));
  return [...new Set(ids)].slice(0, DECK_SIZE);
}

const PLAYER_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function freshPlayerCode() {
  const bytes = randomBytes(8);
  let raw = "";
  for (const byte of bytes) raw += PLAYER_CODE_ALPHABET[byte % PLAYER_CODE_ALPHABET.length];
  return `GM-${raw.slice(0, 4)}-${raw.slice(4)}`;
}

async function ensurePlayerCode(id: string) {
  const rows = await sql<{ telegram_id: string | null; player_code: string | null }>(
    "select telegram_id, player_code from players where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row?.telegram_id || row.player_code) return;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const saved = await sql<{ player_code: string }>(
        `update players set player_code = $2
         where id = $1 and telegram_id is not null and player_code is null
         returning player_code`,
        [id, freshPlayerCode()],
      );
      if (saved[0] || attempt === 5) return;
      const again = await sql<{ player_code: string | null }>("select player_code from players where id = $1", [id]);
      if (again[0]?.player_code) return;
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (code !== "23505") throw error;
    }
  }
}

async function readPlayer(id: string): Promise<PlayerRow | null> {
  const rows = await sql<PlayerRow>(
    `select id, name, guac, streak,
            last_checkin::text as last_checkin,
            quiz_day::text as quiz_day,
            challenge_day::text as challenge_day,
            predict_week, predict_build, predict_settled_week, cards, watched_cards, card_captures, created_at, cosmetics, title, week_key, week_earned,
            telegram_id,
            player_code,
            play_day::text as play_day,
            play_best,
            play_paid,
            play_cleared,
            play_door_coins,
            daily_run_day::text as daily_run_day,
            equipped_frame,
            equipped_ink,
            favorite_deck
     from players where id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function creditPlayer(id: string, amount: number, reason: string) {
  await credit(id, amount, reason);
  return getPlayer(id);
}

export async function creditByCode(code: string, amount: number) {
  const clean = code.replace(/\s+/g, "").toUpperCase();
  if (!/^GM-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(clean)) return { error: "Codice giocatore non valido" };
  const rows = await sql<{ id: string }>("select id from players where player_code = $1", [clean]);
  if (!rows[0]) return { error: "Codice giocatore non trovato" };
  const player = await creditPlayer(rows[0].id, amount, "Accredito");
  if (!player) return { error: "Giocatore non trovato" };
  return { credited: amount, name: player.name, guac: player.guac };
}

async function credit(id: string, amount: number, reason: string) {
  const week = romeWeek();
  await sql(
    `update players
     set guac = guac + $2,
         week_earned = case when week_key = $3 then week_earned + $2 else $2 end,
         week_key = $3
     where id = $1`,
    [id, amount, week],
  );
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, amount, reason]);
}

function asCaptures(value: unknown): Record<string, CardCapture> {
  const source = typeof value === "string" ? safeJson(value) : value;
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};
  const captures: Record<string, CardCapture> = {};
  for (const [cardId, item] of Object.entries(source as Record<string, unknown>)) {
    if (!item || typeof item !== "object") continue;
    const serial = "serial" in item && typeof item.serial === "string" ? item.serial : "";
    const capturedAt = "capturedAt" in item && typeof item.capturedAt === "string" ? item.capturedAt : "";
    if (serial && capturedAt) captures[cardId] = { serial, capturedAt };
  }
  return captures;
}

function safeJson(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

async function ensureCaptures(row: PlayerRow): Promise<PlayerRow> {
  const owned = asCards(row.cards);
  const captures = asCaptures(row.card_captures);
  const missing = owned.filter((cardId) => !captures[cardId]);
  if (missing.length === 0) return row;
  for (const cardId of missing) {
    const card = cardById(cardId);
    const ledger = card
      ? await sql<{ created_at: string | Date }>(
          "select created_at from ledger where player_id = $1 and reason = $2 order by created_at asc limit 1",
          [row.id, `Carta ${card.title}`],
        )
      : [];
    const watch = await sql<{ updated_at: string | Date }>(
      "select updated_at from card_watches where player_id = $1 and card_id = $2",
      [row.id, cardId],
    );
    const stamp = ledger[0]?.created_at ?? watch[0]?.updated_at ?? row.created_at;
    captures[cardId] = {
      serial: cardSerial(row.name, cardId),
      capturedAt: new Date(stamp).toISOString(),
    };
  }
  await sql("update players set card_captures = $2::jsonb where id = $1", [row.id, JSON.stringify(captures)]);
  return { ...row, card_captures: captures };
}

export async function touchWeek(id: string) {
  const week = romeWeek();
  await sql(
    `update players
     set week_earned = case when week_key = $2 then week_earned else 0 end,
         week_key = $2
     where id = $1 and week_key is distinct from $2`,
    [id, week],
  );
}

export async function getPlayer(id: string): Promise<PublicPlayer | null> {
  await touchWeek(id);
  await settlePrediction(id);
  await ensurePlayerCode(id);
  await grantSetRewards(id);
  await syncDoorCoins(id);
  const row = await readPlayer(id);
  if (!row) return null;
  return toPublic(await ensureCaptures(row));
}

async function syncDoorCoins(id: string) {
  const row = await readPlayer(id);
  if (!row) return;
  const cleared = Math.max(0, Math.min(LAST_ROOM, Number(row.play_cleared) || 0));
  const expected = Math.min(LEVELS_PER_WORLD, Math.floor(cleared / LEVELS_PER_WORLD));
  const have = Math.max(0, Math.min(LEVELS_PER_WORLD, Number(row.play_door_coins) || 0));
  if (have >= expected) return;
  await sql("update players set play_door_coins = $2 where id = $1 and play_door_coins < $2", [id, expected]);
}

async function grantSetRewards(id: string) {
  const row = await readPlayer(id);
  if (!row) return;
  const owned = asCards(row.cards);
  const title = collectionTitle(owned);
  const collectionTitles = new Set([...CARD_SETS.map((set) => set.title), ALBUM_TITLE]);
  if (title && row.title !== title && (!row.title || collectionTitles.has(row.title))) {
    await sql("update players set title = $2 where id = $1", [id, title]);
  }
  if (owned.length >= CARDS.length && CARDS.every((card) => owned.includes(card.id)) && !asCards(row.cosmetics).includes(ALBUM_FRAME)) {
    await sql(
      `update players
       set cosmetics = cosmetics || jsonb_build_array($2::text)
       where id = $1 and not (cosmetics ? $2)`,
      [id, ALBUM_FRAME],
    );
  }
}

async function settlePrediction(id: string) {
  const row = await readPlayer(id);
  if (!row?.predict_week || !row.predict_build) return;
  const today = romeToday();
  if (row.predict_week >= today || row.predict_settled_week === row.predict_week) return;
  const claimed = await sql<{ predict_build: string }>(
    `update players
     set predict_settled_week = predict_week
     where id = $1 and predict_week = $2 and predict_settled_week is distinct from predict_week
     returning predict_build`,
    [id, row.predict_week],
  );
  if (!claimed[0]) return;
  const leader = (await portwatchBoard()).builds[0];
  if (!leader || canonicalBuildId(claimed[0].predict_build) !== leader.id) return;
  await credit(id, 8, "Pronostico del giorno");
}

export async function checkIn(id: string): Promise<{ player: PublicPlayer; gained: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, error: "Giocatore non trovato" };
  const today = romeToday();
  const claimed = await sql<{ streak: number }>(
    `update players
     set streak = case when last_checkin = ($2::date - 1) then streak + 1 else 1 end,
         last_checkin = $2::date
     where id = $1 and last_checkin is distinct from $2::date
     returning streak`,
    [id, today],
  );
  if (!claimed[0]) {
    return { player: (await getPlayer(id))!, gained: 0, error: "Oggi hai già ritirato i Guac" };
  }
  const gained = Math.min(30, 12 + claimed[0].streak * 2);
  await credit(id, gained, `Check-in giorno ${claimed[0].streak}`);
  return { player: (await getPlayer(id))!, gained };
}

export async function placePrediction(id: string, buildId: string): Promise<{ player: PublicPlayer; gained: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, error: "Giocatore non trovato" };
  const today = romeToday();
  const known = (await portwatchBoard()).builds.some((b) => b.id === buildId);
  if (!known) {
    return { player: toPublic(row), gained: 0, error: "Build non valida" };
  }
  const claimed = await sql<{ id: string }>(
    `update players set predict_week = $2, predict_build = $3
     where id = $1 and predict_week is distinct from $2
     returning id`,
    [id, today, buildId],
  );
  if (!claimed[0]) {
    return { player: (await getPlayer(id))!, gained: 0, error: "Hai già fatto il pronostico di oggi" };
  }
  return { player: (await getPlayer(id))!, gained: 0 };
}

function watchNeeded(seconds: number) {
  return Math.floor(seconds * 0.92);
}

function checkpointDue(watchedSeconds: number, needed: number, step: number) {
  return step < 1 && watchedSeconds >= Math.floor(needed * 0.5) && watchedSeconds < needed;
}

async function readWatch(id: string, cardId: string, token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const watches = await sql<{ watch_token: string | null }>(
    "select watch_token from card_watches where player_id = $1 and card_id = $2",
    [id, cardId],
  );
  const watch = watches[0];
  if (!watch?.watch_token || watch.watch_token.length !== token.length) return null;
  if (!timingSafeEqual(Buffer.from(watch.watch_token), Buffer.from(token))) return null;
  return watch;
}

export async function startWatch(
  id: string,
  cardId: string,
): Promise<{
  error?: string;
  token?: string;
  watchedSeconds?: number;
  needed?: number;
  complete?: boolean;
  quizPassed?: boolean;
  questions?: WatchQuestion[];
  checkpoint?: WatchQuestion;
}> {
  const card = CARDS.find((item) => item.id === cardId);
  if (!card) return { error: "Carta sconosciuta" };
  if (!(await youtubeVideoIsPublic(card.youtubeId))) return { error: "Il video non è disponibile su YouTube" };
  await sql(
    `update card_watches
     set session_running = false,
         watch_token = null,
         updated_at = now()
     where player_id = $1 and session_running = true`,
    [id],
  );
  for (const item of CARDS) {
    await sql(
      "update card_watches set watched_seconds = least(watched_seconds, $3) where player_id = $1 and card_id = $2",
      [id, item.id, item.seconds],
    );
  }
  const token = randomBytes(24).toString("base64url");
  const saved = await sql<{ watched_seconds: number; quiz_passed: boolean; checkpoint_step: number }>(
    `insert into card_watches (player_id, card_id, watch_token, session_started_at, session_opened_at, session_base_seconds, session_running)
     values ($1, $2, $3, now(), now(), 0, true)
     on conflict (player_id, card_id) do update
       set updated_at = now(), last_position = null, watch_token = $3, session_started_at = now(),
           session_opened_at = now(), session_base_seconds = card_watches.watched_seconds, session_running = true,
           quiz_tries = case when card_watches.quiz_tries >= 5 then 0 else card_watches.quiz_tries end,
           checkpoint_tries = case when card_watches.checkpoint_tries >= 5 then 0 else card_watches.checkpoint_tries end
     returning watched_seconds, quiz_passed, checkpoint_step`,
    [id, cardId, token],
  );
  await sql(
    "update players set active_watch_card = $2, active_watch_token = $3 where id = $1",
    [id, cardId, token],
  );
  const watchedSeconds = saved[0]?.watched_seconds ?? 0;
  const needed = watchNeeded(card.seconds);
  const complete = watchedSeconds >= needed;
  return {
    token,
    watchedSeconds,
    needed,
    complete,
    quizPassed: Boolean(saved[0]?.quiz_passed),
    questions: complete && !saved[0]?.quiz_passed ? watchQuestions(cardId) ?? undefined : undefined,
    checkpoint: checkpointDue(watchedSeconds, needed, saved[0]?.checkpoint_step ?? 0)
      ? watchCheckpoint(cardId) ?? undefined
      : undefined,
  };
}

export async function syncWatch(
  id: string,
  cardId: string,
  token: string,
  position: number,
): Promise<{
  player: PublicPlayer;
  complete: boolean;
  watchedSeconds: number;
  needed: number;
  quizPassed?: boolean;
  questions?: WatchQuestion[];
  checkpoint?: WatchQuestion;
  error?: string;
}> {
  const row = await readPlayer(id);
  const card = CARDS.find((item) => item.id === cardId);
  const needed = card ? watchNeeded(card.seconds) : 0;
  if (!row) return { player: null as unknown as PublicPlayer, complete: false, watchedSeconds: 0, needed, error: "Giocatore non trovato" };
  if (!card) return { player: toPublic(row), complete: false, watchedSeconds: 0, needed, error: "Carta sconosciuta" };
  if (!(await readWatch(id, cardId, token))) {
    return { player: toPublic(row), complete: false, watchedSeconds: 0, needed, error: "Apri il video prima di continuare" };
  }
  if (!Number.isFinite(position) || position < 0 || position > card.seconds + 2) {
    return { player: toPublic(row), complete: false, watchedSeconds: 0, needed, error: "Visione non valida" };
  }

  const current = await sql<{
    watched_seconds: number;
    last_position: number | null;
    elapsed: number;
    session_base_seconds: number;
    opened: number;
    checkpoint_step: number;
  }>(
    `select watched_seconds, last_position, checkpoint_step,
            extract(epoch from (now() - coalesce(session_started_at, now()))) as elapsed,
            session_base_seconds,
            extract(epoch from (now() - coalesce(session_opened_at, session_started_at, now()))) as opened
     from card_watches
     where player_id = $1 and card_id = $2 and watch_token = $3 and session_running = true`,
    [id, cardId, token],
  );
  const watch = current[0];
  if (!watch) {
    return { player: toPublic(row), complete: false, watchedSeconds: 0, needed, error: "Visione non valida" };
  }
  const elapsed = Number(watch.elapsed) || 0;
  const previous = watch.last_position == null ? null : Number(watch.last_position);
  const advance = previous == null ? 0 : position - previous;
  const playingThrough = previous != null && elapsed >= 2 && elapsed <= 8 && advance >= 0.35 && advance <= elapsed + 1.25;
  const waiting = checkpointDue(Number(watch.watched_seconds) || 0, needed, Number(watch.checkpoint_step) || 0);
  const added = playingThrough && !waiting ? Math.min(6, Math.floor(elapsed)) : 0;
  const wall = Math.max(0, Math.floor(Number(watch.opened) || 0));
  const nextSeconds = Math.min(card.seconds, Number(watch.session_base_seconds) + wall, Number(watch.watched_seconds) + added);

  const credited = await sql<{ watched_seconds: number }>(
    `update card_watches
     set watched_seconds = $4,
         last_position = $5,
         session_started_at = now(),
         updated_at = now()
     where player_id = $1 and card_id = $2 and watch_token = $3 and session_running = true
       and watched_seconds = $6
       and exists (
         select 1 from players
         where id = $1 and active_watch_card = $2 and active_watch_token = $3
       )
     returning watched_seconds`,
    [id, cardId, token, nextSeconds, position, Number(watch.watched_seconds) || 0],
  );
  if (!credited[0]) {
    return { player: toPublic(row), complete: false, watchedSeconds: 0, needed, error: "Visione non valida" };
  }
  const watchedSeconds = credited[0].watched_seconds;
  const complete = watchedSeconds >= needed;
  const passed = complete
    ? await sql<{ quiz_passed: boolean }>(
        "select quiz_passed from card_watches where player_id = $1 and card_id = $2",
        [id, cardId],
      )
    : [];
  return {
    player: (await getPlayer(id))!,
    complete,
    watchedSeconds,
    needed,
    quizPassed: Boolean(passed[0]?.quiz_passed),
    questions: complete && !passed[0]?.quiz_passed ? watchQuestions(cardId) ?? undefined : undefined,
    checkpoint: checkpointDue(watchedSeconds, needed, Number(watch.checkpoint_step) || 0)
      ? watchCheckpoint(cardId) ?? undefined
      : undefined,
  };
}

export async function answerWatchCheckpoint(
  id: string,
  cardId: string,
  token: string,
  answer: number,
): Promise<{ error?: string; checkpointPassed?: boolean }> {
  const card = CARDS.find((item) => item.id === cardId);
  if (!card) return { error: "Carta sconosciuta" };
  if (!(await readWatch(id, cardId, token))) return { error: "Apri il video prima di continuare" };
  const needed = watchNeeded(card.seconds);
  const rows = await sql<{ watched_seconds: number; checkpoint_step: number; checkpoint_tries: number }>(
    `select watched_seconds, checkpoint_step, checkpoint_tries
     from card_watches
     where player_id = $1 and card_id = $2 and watch_token = $3 and session_running = true`,
    [id, cardId, token],
  );
  const watch = rows[0];
  if (!watch || !checkpointDue(watch.watched_seconds, needed, watch.checkpoint_step)) {
    return { error: "La domanda di controllo non è ancora pronta" };
  }
  if (watch.checkpoint_tries >= 5) return { error: "Hai sbagliato troppe volte. Riapri il video e riprova." };
  if (!watchCheckpointMatch(cardId, answer)) {
    await sql(
      "update card_watches set checkpoint_tries = checkpoint_tries + 1, updated_at = now() where player_id = $1 and card_id = $2 and watch_token = $3",
      [id, cardId, token],
    );
    return { error: "Risposta non corretta" };
  }
  await sql(
    "update card_watches set checkpoint_step = 1, updated_at = now() where player_id = $1 and card_id = $2 and watch_token = $3",
    [id, cardId, token],
  );
  return { checkpointPassed: true };
}

export async function stopWatch(id: string, cardId: string, token: string): Promise<{ watchedSeconds: number; error?: string }> {
  const card = CARDS.find((item) => item.id === cardId);
  if (!card) return { watchedSeconds: 0, error: "Carta sconosciuta" };
  if (!(await readWatch(id, cardId, token))) return { watchedSeconds: 0, error: "Visione non valida" };
  const saved = await sql<{ watched_seconds: number }>(
    `update card_watches
     set session_running = false,
         watch_token = null,
         updated_at = now()
     where player_id = $1 and card_id = $2 and watch_token = $3
     returning watched_seconds`,
    [id, cardId, token],
  );
  await sql(
    `update players
     set active_watch_card = null, active_watch_token = null
     where id = $1 and active_watch_card = $2 and active_watch_token = $3`,
    [id, cardId, token],
  );
  return { watchedSeconds: saved[0]?.watched_seconds ?? 0 };
}

export async function unlockCard(
  id: string,
  cardId: string,
  answers: number[],
  token: string,
): Promise<{ player: PublicPlayer; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  const card = CARDS.find((c) => c.id === cardId);
  if (!card) return { player: toPublic(row), error: "Carta sconosciuta" };
  if (asCards(row.cards).includes(cardId)) return { player: toPublic(row), error: "Carta già tua" };
  if (!(await readWatch(id, cardId, token))) {
    return { player: toPublic(row), error: "Apri il video e tienilo aperto per ottenere la carta" };
  }
  const active = await sql<{ id: string }>(
    `select id from players
     where id = $1 and active_watch_card = $2 and active_watch_token = $3`,
    [id, cardId, token],
  );
  if (!active[0]) {
    return { player: toPublic(row), error: "Apri il video e tienilo aperto per ottenere la carta" };
  }
  const watches = await sql<{
    watched_seconds: number;
    quiz_passed: boolean;
    quiz_tries: number;
    quiz_asked_at: string | Date | null;
    session_running: boolean;
  }>(
    `select watched_seconds, quiz_passed, quiz_tries, quiz_asked_at, session_running
     from card_watches
     where player_id = $1 and card_id = $2 and watch_token = $3`,
    [id, cardId, token],
  );
  const watch = watches[0];
  if (!watch?.session_running || watch.watched_seconds < watchNeeded(card.seconds)) {
    return { player: toPublic(row), error: "Guarda il video fino alla fine per ottenere la carta" };
  }
  if (!watch.quiz_passed) {
    if (watch.quiz_tries >= 5) {
      return { player: toPublic(row), error: "Hai sbagliato troppe volte. Riapri il video e riprova." };
    }
    const askedAt = watch.quiz_asked_at ? new Date(watch.quiz_asked_at).getTime() : 0;
    if (askedAt && Date.now() - askedAt < 2000) {
      return { player: toPublic(row), error: "Aspetta un attimo prima di riprovare" };
    }
    const clean = answers.map((value) => Number(value));
    if (!watchAnswersMatch(cardId, clean)) {
      await sql(
        `update card_watches
         set quiz_tries = quiz_tries + 1, quiz_asked_at = now(), updated_at = now()
         where player_id = $1 and card_id = $2 and watch_token = $3 and session_running = true`,
        [id, cardId, token],
      );
      return { player: toPublic(row), error: "Risposta non corretta. Riguarda il video e riprova." };
    }
    await sql(
      `update card_watches
       set quiz_passed = true, quiz_asked_at = now(), updated_at = now()
       where player_id = $1 and card_id = $2 and watch_token = $3 and session_running = true`,
      [id, cardId, token],
    );
    await sql(
      `update players
       set watched_cards = case when watched_cards ? $2 then watched_cards else watched_cards || jsonb_build_array($2::text) end
       where id = $1`,
      [id, cardId],
    );
  }
  const claimed = await sql<{ id: string }>(
    `update players
     set cards = cards || jsonb_build_array($2::text)
     where id = $1 and not (cards ? $2)
     returning id`,
    [id, cardId],
  );
  if (!claimed[0]) return { player: (await getPlayer(id))!, error: "Carta già tua" };
  await grantSetRewards(id);
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 0, `Carta ${card.title}`]);
  const capture = { serial: cardSerial(row.name, cardId), capturedAt: new Date().toISOString() };
  await sql(
    `update players
     set card_captures = coalesce(card_captures, '{}'::jsonb) || jsonb_build_object($2::text, $3::jsonb)
     where id = $1`,
    [id, cardId, JSON.stringify(capture)],
  );
  return { player: (await getPlayer(id))! };
}

export async function startRun(id: string, room: number): Promise<{ token?: string; seed?: string; room?: number; best?: number; cleared?: number; paid?: number; player?: PublicPlayer; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { error: "Giocatore non trovato" };
  const cleared = Math.max(0, Math.min(LAST_ROOM, Number(row.play_cleared) || 0));
  const daily = room === DAILY_ROOM_ID;
  if (!Number.isInteger(room) || (!daily && (room < 1 || room > LAST_ROOM))) return { error: "Stanza non valida" };
  if (!daily && room > cleared + 1) return { error: "Prima finisci la stanza precedente" };
  const today = romeToday();
  if (daily && dateOnly(row.daily_run_day) === today) return { error: "La stanza del giorno è già fatta" };
  const token = randomBytes(24).toString("base64url");
  const seed = daily ? `daily:${today}` : randomBytes(16).toString("base64url");
  const cost = entryCost(room);
  let paid = 0;
  let started = false;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const fresh = await readPlayer(id);
    if (!fresh) return { error: "Giocatore non trovato" };
    const guac = Math.max(0, Number(fresh.guac) || 0);
    paid = Math.min(cost, guac);
    const saved = await sql<{ id: string }>(
      `update players
       set guac = guac - $2,
           week_earned = greatest(0, week_earned - $2),
           play_token = $3,
           play_seed = $4,
           play_started_at = now(),
           play_room = $5
       where id = $1 and guac = $6
       returning id`,
      [id, paid, token, seed, room, guac],
    );
    if (!saved[0]) continue;
    started = true;
    break;
  }
  if (!started) return { error: "La partita non è partita. Riprova." };
  if (paid > 0) {
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, -paid, `Salto di Guacha: ingresso stanza ${room}`]);
  }
  const latest = await readPlayer(id);
  return {
    token,
    seed,
    room,
    cleared,
    paid,
    player: (await getPlayer(id)) ?? undefined,
    best: latest && dateOnly(latest.play_day) === today ? latest.play_best : 0,
  };
}

export async function finishRun(
  id: string,
  token: string,
  rawInputs: unknown,
): Promise<{ player: PublicPlayer | null; score: number; gained: number; lost: number; best: number; coins: number; survivedMs: number; won: boolean; cleared: number; doorCoins: number; doorOpened: boolean; fruitCard: string | null; worldsReset: boolean; error?: string }> {
  const emptyDoor = { doorCoins: 0, doorOpened: false, fruitCard: null as string | null, worldsReset: false };
  const row = await readPlayer(id);
  if (!row) return { player: null, score: 0, gained: 0, lost: 0, best: 0, coins: 0, survivedMs: 0, won: false, cleared: 0, ...emptyDoor, error: "Giocatore non trovato" };
  const inputs = cleanInputs(rawInputs);
  if (!inputs || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    return { player: toPublic(row), score: 0, gained: 0, lost: 0, best: 0, coins: 0, survivedMs: 0, won: false, cleared: Number(row.play_cleared) || 0, ...emptyDoor, doorCoins: Number(row.play_door_coins) || 0, error: "Partita non valida" };
  }
  const claimed = await sql<{ play_seed: string; play_started_at: string | Date; play_room: number | null }>(
    `update players
     set play_token = null
     where id = $1 and play_token = $2 and play_started_at > now() - interval '120 seconds'
     returning play_seed, play_started_at, play_room`,
    [id, token],
  );
  if (!claimed[0]?.play_seed) {
    return { player: (await getPlayer(id))!, score: 0, gained: 0, lost: 0, best: 0, coins: 0, survivedMs: 0, won: false, cleared: Number(row.play_cleared) || 0, ...emptyDoor, doorCoins: Number(row.play_door_coins) || 0, error: "Partita scaduta. Riprova." };
  }
  const room = Number(claimed[0].play_room) || 1;
  await sql(
    "update players set play_seed = null, play_started_at = null, play_room = null where id = $1 and play_seed = $2 and play_token is null",
    [id, claimed[0].play_seed],
  );
  const started = new Date(claimed[0].play_started_at).getTime();
  const wallMs = Math.max(0, Date.now() - started);
  const result = simulateRoom(claimed[0].play_seed, room, inputs, wallMs + 1200);
  if (result.won && result.survivedMs < 2500) {
    return { player: (await getPlayer(id))!, score: 0, gained: 0, lost: 0, best: 0, coins: 0, survivedMs: result.survivedMs, won: false, cleared: Number(row.play_cleared) || 0, ...emptyDoor, doorCoins: Number(row.play_door_coins) || 0, error: "Partita troppo corta" };
  }
  if (result.won && room !== DAILY_ROOM_ID) {
    await sql(
      "update players set play_cleared = greatest(play_cleared, $2) where id = $1",
      [id, room],
    );
  }
  const door = await settleWorldDoor(id, room, result.won);
  const settled = room === DAILY_ROOM_ID
    ? result.won
      ? await settleDailyReward(id, result.score)
      : { gained: 0, best: result.score, lost: 0 }
    : result.won
      ? await settleRunReward(id, result.score, true)
      : { gained: 0, best: result.score, lost: await settleRunLoss(id, room) };
  const fresh = await readPlayer(id);
  return {
    player: (await getPlayer(id))!,
    score: result.score,
    gained: settled.gained,
    lost: "lost" in settled ? settled.lost : 0,
    best: settled.best,
    coins: result.coins,
    survivedMs: result.survivedMs,
    won: result.won,
    cleared: Math.max(0, Math.min(LAST_ROOM, Number(fresh?.play_cleared) || 0)),
    doorCoins: door.doorCoins,
    doorOpened: door.doorOpened,
    fruitCard: door.fruitCard,
    worldsReset: door.worldsReset,
  };
}

async function settleWorldDoor(id: string, room: number, won: boolean) {
  const row = await readPlayer(id);
  const current = Math.max(0, Math.min(LEVELS_PER_WORLD, Number(row?.play_door_coins) || 0));
  if (!row || !won || room === DAILY_ROOM_ID || levelOf(room) !== 10) {
    return { doorCoins: current, doorOpened: false, fruitCard: null as string | null, worldsReset: false };
  }
  await syncDoorCoins(id);
  const synced = await readPlayer(id);
  const world = worldOf(room);
  const before = Math.max(0, Math.min(LEVELS_PER_WORLD, Number(synced?.play_door_coins) || 0));
  const doorCoins = Math.max(before, world);
  if (doorCoins !== before) {
    await sql("update players set play_door_coins = $2 where id = $1", [id, doorCoins]);
  }
  if (room !== LAST_ROOM || doorCoins < LEVELS_PER_WORLD) {
    return { doorCoins, doorOpened: false, fruitCard: null as string | null, worldsReset: false };
  }
  const owned = asCards((await readPlayer(id))?.cards);
  const prize = FRUIT_CARDS.find((card) => !owned.includes(card.id)) ?? null;
  if (prize) await grantFruitCard(id, prize.id, prize.title);
  await sql("update players set play_cleared = 0, play_door_coins = 0 where id = $1", [id]);
  return { doorCoins: LEVELS_PER_WORLD, doorOpened: true, fruitCard: prize?.id ?? null, worldsReset: true };
}

async function grantFruitCard(id: string, cardId: string, title: string) {
  const row = await readPlayer(id);
  if (!row) return;
  const claimed = await sql<{ id: string }>(
    `update players
     set cards = cards || jsonb_build_array($2::text)
     where id = $1 and not (cards ? $2)
     returning id`,
    [id, cardId],
  );
  if (!claimed[0]) return;
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 0, `Carta ${title}`]);
  const capture = { serial: cardSerial(row.name, cardId), capturedAt: new Date().toISOString() };
  await sql(
    `update players
     set card_captures = coalesce(card_captures, '{}'::jsonb) || jsonb_build_object($2::text, $3::jsonb)
     where id = $1`,
    [id, cardId, JSON.stringify(capture)],
  );
}

async function settleDailyReward(id: string, score: number) {
  const today = romeToday();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const fresh = await readPlayer(id);
    if (!fresh) return { gained: 0, best: score };
    if (dateOnly(fresh.daily_run_day) === today) return { gained: 0, best: score };
    const saved = await sql<{ id: string }>(
      `update players
       set daily_run_day = $2::date
       where id = $1 and coalesce(daily_run_day::text, '') = $3
       returning id`,
      [id, today, dateOnly(fresh.daily_run_day) ?? ""],
    );
    if (!saved[0]) continue;
    await credit(id, DAILY_PRIZE, "Salto di Guacha: stanza del giorno");
    return { gained: DAILY_PRIZE, best: score };
  }
  return { gained: 0, best: score };
}

async function settleRunLoss(id: string, room: number) {
  const today = romeToday();
  const cost = lossCost(room);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const fresh = await sql<{ guac: number; play_loss_day: string | Date | null; play_lost: number }>(
      "select guac, play_loss_day::text as play_loss_day, play_lost from players where id = $1",
      [id],
    );
    const row = fresh[0];
    if (!row) return 0;
    const sameDay = dateOnly(row.play_loss_day) === today;
    const already = sameDay ? Number(row.play_lost) || 0 : 0;
    const roomLeft = Math.max(0, 8 - already);
    const lost = Math.max(0, Math.min(cost, roomLeft, Number(row.guac) || 0));
    if (lost <= 0) {
      await sql(
        "update players set play_loss_day = $2::date, play_lost = $3 where id = $1 and coalesce(play_loss_day::text, '') = $4 and play_lost = $5",
        [id, today, already, dateOnly(row.play_loss_day) ?? "", Number(row.play_lost) || 0],
      );
      return 0;
    }
    const saved = await sql<{ id: string }>(
      `update players
       set guac = guac - $2,
           week_earned = greatest(0, week_earned - $2),
           play_loss_day = $3::date,
           play_lost = $4
       where id = $1 and guac = $5 and play_lost = $6 and coalesce(play_loss_day::text, '') = $7
       returning id`,
      [id, lost, today, already + lost, Number(row.guac) || 0, Number(row.play_lost) || 0, dateOnly(row.play_loss_day) ?? ""],
    );
    if (!saved[0]) continue;
    await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, -lost, `Salto di Guacha: caduta stanza ${room}`]);
    return lost;
  }
  return 0;
}

async function settleRunReward(id: string, score: number, won: boolean) {
  const today = romeToday();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const fresh = await readPlayer(id);
    if (!fresh) return { gained: 0, best: 0 };
    const sameDay = dateOnly(fresh.play_day) === today;
    const previousBest = sameDay ? fresh.play_best : 0;
    const previousPaid = sameDay ? fresh.play_paid : 0;
    const best = Math.max(previousBest, score);
    const reward = guacForRun(best, won || previousBest > 0);
    const gained = Math.max(0, reward - previousPaid);
    const saved = await sql<{ id: string }>(
      `update players
       set play_day = $2::date,
           play_best = $3,
           play_paid = $4
       where id = $1
         and play_paid = $5
         and play_best = $6
         and coalesce(play_day::text, '') = $7
       returning id`,
      [id, today, best, previousPaid + gained, fresh.play_paid, fresh.play_best, dateOnly(fresh.play_day) ?? ""],
    );
    if (!saved[0]) continue;
    if (gained > 0) await credit(id, gained, `Salto di Guacha: ${score}`);
    return { gained, best };
  }
  const latest = await readPlayer(id);
  return {
    gained: 0,
    best: latest && dateOnly(latest.play_day) === today ? latest.play_best : score,
  };
}

export async function buyItem(id: string, itemId: string): Promise<{ player: PublicPlayer; unlocked?: string; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  const item = SHOP.find((s) => s.id === itemId);
  if (!item) return { player: toPublic(row), error: "Oggetto sconosciuto" };
  const bought = await sql<{ guac: number }>(
    `update players
     set guac = guac - $2,
         cosmetics = cosmetics || jsonb_build_array($3::text)
     where id = $1 and guac >= $2 and not (cosmetics ? $3)
     returning guac`,
    [id, item.cost, item.id],
  );
  if (!bought[0]) {
    const fresh = (await getPlayer(id))!;
    return { player: fresh, error: fresh.cosmetics.includes(item.id) ? "Già acquistato" : "Guac insufficienti" };
  }
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, -item.cost, item.name]);
  if (item.kind === "frame") await sql("update players set equipped_frame = $2 where id = $1", [id, item.id]);
  if (item.kind === "ink") await sql("update players set equipped_ink = $2 where id = $1", [id, item.id]);
  return { player: (await getPlayer(id))! };
}

export async function equipItem(id: string, itemId: string): Promise<{ player: PublicPlayer; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  const cosmetics = asCards(row.cosmetics);
  if (!cosmetics.includes(itemId)) return { player: toPublic(row), error: "Questo pezzo non è tuo" };
  if (itemId.startsWith("frame-")) {
    await sql("update players set equipped_frame = $2 where id = $1", [id, itemId]);
  } else if (itemId.startsWith("ink-") && SHOP.some((item) => item.id === itemId && item.kind === "ink")) {
    await sql("update players set equipped_ink = $2 where id = $1", [id, itemId]);
  } else {
    return { player: toPublic(row), error: "Oggetto sconosciuto" };
  }
  return { player: (await getPlayer(id))! };
}

export async function ledgerFor(id: string) {
  return sql<{ amount: number; reason: string; created_at: string }>(
    "select amount, reason, created_at from ledger where player_id = $1 order by created_at desc limit 20",
    [id],
  );
}

export async function saveDeck(id: string, raw: unknown): Promise<{ player: PublicPlayer; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  if (!Array.isArray(raw) || raw.length > DECK_SIZE || raw.some((item) => typeof item !== "string")) {
    return { player: toPublic(row), error: "Il deck ha 3 carte" };
  }
  const owned = new Set(asCards(row.cards));
  const deck = [...new Set(raw as string[])];
  if (deck.length !== raw.length || deck.some((cardId) => !owned.has(cardId) || !cardById(cardId))) {
    return { player: toPublic(row), error: "Puoi mettere solo carte tue" };
  }
  await sql("update players set favorite_deck = $2::jsonb where id = $1", [id, JSON.stringify(deck)]);
  return { player: (await getPlayer(id))! };
}

export async function publicProfile(id: string) {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) return null;
  const rows = await sql<{
    id: string;
    name: string;
    title: string | null;
    created_at: string | Date;
    cards: unknown;
    favorite_deck: unknown;
    has_photo: boolean;
    photo_at: Date | string | null;
  }>(
    `select id, name, title, created_at, cards, favorite_deck,
            (telegram_photo is not null) as has_photo, telegram_photo_at as photo_at
     from players where id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  const owned = asCards(row.cards);
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    cards: owned.length,
    deck: asDeck(row.favorite_deck, owned),
    hasPhoto: row.has_photo,
    photoAt: row.photo_at,
  };
}

export async function leaderboard() {
  const week = romeWeek();
  return sql<{ id: string; name: string; cosmetics: string[] | string; equipped_frame: string | null; equipped_ink: string | null; week_earned: number; has_photo: boolean; photo_at: Date | string | null }>(
    `select id, name, cosmetics, equipped_frame, equipped_ink, week_earned, (telegram_photo is not null) as has_photo, telegram_photo_at as photo_at from players
     where week_key = $1
     order by week_earned desc, name asc
     limit 40`,
    [week],
  );
}

export async function leaderboardPlayer(id: string) {
  const week = romeWeek();
  const rows = await sql<{ id: string; name: string; cosmetics: string[] | string; equipped_frame: string | null; equipped_ink: string | null; week_earned: number; has_photo: boolean; photo_at: Date | string | null }>(
    `select id, name, cosmetics, equipped_frame, equipped_ink, week_earned, (telegram_photo is not null) as has_photo, telegram_photo_at as photo_at from players
     where id = $1 and week_key = $2
     limit 1`,
    [id, week],
  );
  return rows[0] ?? null;
}

export async function cardLeaderboard() {
  return sql<{ id: string; name: string; cosmetics: string[] | string; equipped_frame: string | null; equipped_ink: string | null; cards: number; has_photo: boolean; photo_at: Date | string | null }>(
    `select id, name, cosmetics, equipped_frame, equipped_ink, jsonb_array_length(cards) as cards, (telegram_photo is not null) as has_photo, telegram_photo_at as photo_at
     from players
     where jsonb_array_length(cards) > 0
     order by cards desc, name asc
     limit 20`,
  );
}

export function frameOf(cosmetics: unknown, equipped?: string | null) {
  return ownedFrame(asCards(cosmetics), equipped);
}

export function inkOf(cosmetics: unknown, equipped?: string | null) {
  return ownedInk(asCards(cosmetics), equipped);
}
