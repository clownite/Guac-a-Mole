import { CARDS, CHALLENGE, QUIZ, SHOP } from "./data";
import { sql } from "./db";
import { cleanName, romeToday, romeWeek } from "./time";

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
  cards: string[];
  cosmetics: string[];
  title: string | null;
  week_key: string | null;
  week_earned: number;
};

export type PublicPlayer = {
  id: string;
  name: string;
  guac: number;
  streak: number;
  checkedInToday: boolean;
  quizDone: boolean;
  challengeDone: boolean;
  prediction: string | null;
  cards: string[];
  cosmetics: string[];
  title: string | null;
  weekEarned: number;
  today: string;
  week: string;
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
    id: row.id,
    name: row.name,
    guac: row.guac,
    streak: row.streak,
    checkedInToday: dateOnly(row.last_checkin) === today,
    quizDone: dateOnly(row.quiz_day) === today,
    challengeDone: dateOnly(row.challenge_day) === today,
    prediction: row.predict_week === week ? row.predict_build : null,
    cards: asCards(row.cards),
    cosmetics: asCards(row.cosmetics),
    title: row.title,
    weekEarned: row.week_key === week ? row.week_earned : 0,
    today,
    week,
  };
}

async function readPlayer(id: string): Promise<PlayerRow | null> {
  const rows = await sql<PlayerRow>(
    `select id, name, guac, streak,
            last_checkin::text as last_checkin,
            quiz_day::text as quiz_day,
            challenge_day::text as challenge_day,
            predict_week, predict_build, cards, cosmetics, title, week_key, week_earned
     from players where id = $1`,
    [id],
  );
  return rows[0] ?? null;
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

async function debit(id: string, amount: number, reason: string): Promise<boolean> {
  const rows = await sql<{ guac: number }>(
    "update players set guac = guac - $2 where id = $1 and guac >= $2 returning guac",
    [id, amount],
  );
  if (!rows[0]) return false;
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, -amount, reason]);
  return true;
}

export async function ensurePlayer(id: string, name: string): Promise<PublicPlayer> {
  const existing = await readPlayer(id);
  if (existing) {
    if (name && name !== existing.name) {
      await sql("update players set name = $2 where id = $1", [id, cleanName(name)]);
    }
    const fresh = await readPlayer(id);
    return toPublic(fresh!);
  }
  await sql(
    "insert into players (id, name, guac, week_key, week_earned) values ($1, $2, 40, $3, 40)",
    [id, cleanName(name), romeWeek()],
  );
  await sql("insert into ledger (player_id, amount, reason) values ($1, $2, $3)", [id, 40, "Benvenuto nella League"]);
  return toPublic((await readPlayer(id))!);
}

export async function getPlayer(id: string): Promise<PublicPlayer | null> {
  const row = await readPlayer(id);
  return row ? toPublic(row) : null;
}

export async function checkIn(id: string): Promise<{ player: PublicPlayer; gained: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, error: "Giocatore non trovato" };
  const today = romeToday();
  if (dateOnly(row.last_checkin) === today) {
    return { player: toPublic(row), gained: 0, error: "Oggi hai già ritirato i Guac" };
  }
  const yesterday = romeToday(new Date(Date.now() - 86400000));
  const streak = dateOnly(row.last_checkin) === yesterday ? row.streak + 1 : 1;
  const gained = Math.min(30, 12 + streak * 2);
  await sql("update players set streak = $2, last_checkin = $3 where id = $1", [id, streak, today]);
  await credit(id, gained, `Check-in giorno ${streak}`);
  return { player: (await getPlayer(id))!, gained };
}

export async function submitQuiz(id: string, answers: number[]): Promise<{ player: PublicPlayer; gained: number; correct: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, correct: 0, error: "Giocatore non trovato" };
  if (dateOnly(row.quiz_day) === romeToday()) {
    return { player: toPublic(row), gained: 0, correct: 0, error: "Il quiz di oggi è già fatto" };
  }
  if (!Array.isArray(answers) || answers.length !== QUIZ.length) {
    return { player: toPublic(row), gained: 0, correct: 0, error: "Risposte incomplete" };
  }
  const correct = QUIZ.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const gained = correct * 8 + (correct === QUIZ.length ? 20 : 0);
  await sql("update players set quiz_day = $2 where id = $1", [id, romeToday()]);
  if (gained > 0) await credit(id, gained, `Quiz del giorno: ${correct}/${QUIZ.length}`);
  return { player: (await getPlayer(id))!, gained, correct };
}

export async function submitChallenge(id: string, answers: number[]): Promise<{ player: PublicPlayer; gained: number; correct: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, correct: 0, error: "Giocatore non trovato" };
  if (dateOnly(row.challenge_day) === romeToday()) {
    return { player: toPublic(row), gained: 0, correct: 0, error: "La sfida di oggi è già fatta" };
  }
  if (!Array.isArray(answers) || answers.length !== CHALLENGE.length) {
    return { player: toPublic(row), gained: 0, correct: 0, error: "Risposte incomplete" };
  }
  const correct = CHALLENGE.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const gained = correct * 10;
  await sql("update players set challenge_day = $2 where id = $1", [id, romeToday()]);
  if (gained > 0) await credit(id, gained, `Sfida PortWatch: ${correct}/${CHALLENGE.length}`);
  return { player: (await getPlayer(id))!, gained, correct };
}

export async function placePrediction(id: string, buildId: string): Promise<{ player: PublicPlayer; gained: number; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, gained: 0, error: "Giocatore non trovato" };
  const week = romeWeek();
  if (row.predict_week === week) {
    return { player: toPublic(row), gained: 0, error: "Hai già fatto il pronostico di questa settimana" };
  }
  const { BUILDS } = await import("./data");
  if (!BUILDS.some((b) => b.id === buildId)) {
    return { player: toPublic(row), gained: 0, error: "Build non valida" };
  }
  await sql("update players set predict_week = $2, predict_build = $3 where id = $1", [id, week, buildId]);
  await credit(id, 6, "Pronostico della settimana");
  return { player: (await getPlayer(id))!, gained: 6 };
}

export async function unlockCard(id: string, cardId: string): Promise<{ player: PublicPlayer; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  const card = CARDS.find((c) => c.id === cardId);
  if (!card) return { player: toPublic(row), error: "Carta sconosciuta" };
  const owned = asCards(row.cards);
  if (owned.includes(cardId)) return { player: toPublic(row), error: "Carta già tua" };
  const paid = await debit(id, card.cost, `Carta ${card.title}`);
  if (!paid) return { player: toPublic(row), error: "Guac insufficienti" };
  owned.push(cardId);
  await sql("update players set cards = $2::jsonb where id = $1", [id, JSON.stringify(owned)]);
  return { player: (await getPlayer(id))! };
}

export async function buyItem(id: string, itemId: string): Promise<{ player: PublicPlayer; unlocked?: string; error?: string }> {
  const row = await readPlayer(id);
  if (!row) return { player: null as unknown as PublicPlayer, error: "Giocatore non trovato" };
  const item = SHOP.find((s) => s.id === itemId);
  if (!item) return { player: toPublic(row), error: "Oggetto sconosciuto" };
  const cosmetics = asCards(row.cosmetics);
  if (item.kind !== "pack" && cosmetics.includes(item.id)) {
    return { player: toPublic(row), error: "Già acquistato" };
  }
  const paid = await debit(id, item.cost, item.name);
  if (!paid) return { player: toPublic(row), error: "Guac insufficienti" };

  if (item.kind === "pack") {
    const owned = asCards(row.cards);
    const missing = CARDS.filter((c) => !owned.includes(c.id));
    if (missing.length === 0) {
      await credit(id, item.cost, "Rimborso pacchetto: collezione completa");
      return { player: (await getPlayer(id))!, error: "Hai già tutte le carte" };
    }
    const pick = missing[Math.floor(Math.random() * missing.length)];
    owned.push(pick.id);
    await sql("update players set cards = $2::jsonb where id = $1", [id, JSON.stringify(owned)]);
    return { player: (await getPlayer(id))!, unlocked: pick.title };
  }

  cosmetics.push(item.id);
  const title = item.kind === "title" ? item.name : row.title;
  await sql("update players set cosmetics = $2::jsonb, title = $3 where id = $1", [id, JSON.stringify(cosmetics), title]);
  return { player: (await getPlayer(id))! };
}

export async function ledgerFor(id: string) {
  return sql<{ amount: number; reason: string; created_at: string }>(
    "select amount, reason, created_at from ledger where player_id = $1 order by created_at desc limit 20",
    [id],
  );
}

export async function leaderboard() {
  const week = romeWeek();
  return sql<{ id: string; name: string; title: string | null; week_earned: number }>(
    `select id, name, title, week_earned from players
     where week_key = $1
     order by week_earned desc, name asc
     limit 20`,
    [week],
  );
}
