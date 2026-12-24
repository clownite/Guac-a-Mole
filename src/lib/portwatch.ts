import { BUILDS, SNAPSHOT_DATE, type Build } from "./data";

const SOURCE = "https://portwatch-vi.xyz/data/community.json";
const LIVE_TTL_MS = 10 * 60 * 1000;
const FALLBACK_TTL_MS = 60 * 1000;

export type PortwatchBoard = {
  builds: Build[];
  label: string;
  live: boolean;
};

const memory = globalThis as unknown as { portwatchBoard?: { at: number; board: PortwatchBoard } };

const LEGACY_IDS: Record<string, string> = { penguin: "pengvin" };

export function canonicalBuildId(id: string) {
  return LEGACY_IDS[id] ?? id;
}

function snapshot(): PortwatchBoard {
  return {
    builds: [...BUILDS].sort((a, b) => b.score - a.score),
    label: SNAPSHOT_DATE,
    live: false,
  };
}

function romeLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return SNAPSHOT_DATE;
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function parseBoard(body: unknown): PortwatchBoard | null {
  if (!body || typeof body !== "object") return null;
  const record = body as { updated?: unknown; builds?: unknown };
  if (!record.builds || typeof record.builds !== "object") return null;
  const builds: Build[] = [];
  for (const [id, value] of Object.entries(record.builds as Record<string, unknown>)) {
    if (!/^[a-z0-9-]{2,40}$/.test(id) || !value || typeof value !== "object") continue;
    const row = value as {
      name?: unknown;
      status?: unknown;
      testers?: unknown;
      lab?: { score?: unknown; reached?: unknown };
      modes?: { on?: { fps?: unknown } };
    };
    if (row.status !== "testing" || row.lab?.reached !== "playable") continue;
    const score = Number(row.lab?.score);
    const fps = Number(row.modes?.on?.fps);
    const testers = Number(row.testers);
    const name = typeof row.name === "string" ? row.name.trim().slice(0, 40) : "";
    if (!name || !Number.isFinite(score) || score < 0 || score > 100) continue;
    if (!Number.isFinite(fps) || fps < 0 || fps > 400) continue;
    if (!Number.isFinite(testers) || testers < 0 || testers > 10_000_000) continue;
    builds.push({
      id,
      name,
      score,
      fps: Math.round(fps * 10) / 10,
      testers: Math.round(testers),
    });
  }
  if (builds.length === 0) return null;
  builds.sort((a, b) => b.score - a.score || b.testers - a.testers || a.name.localeCompare(b.name));
  return {
    builds: builds.slice(0, 6),
    label: romeLabel(typeof record.updated === "string" ? record.updated : ""),
    live: true,
  };
}

export async function portwatchBoard(): Promise<PortwatchBoard> {
  const cached = memory.portwatchBoard;
  if (cached && Date.now() - cached.at < (cached.board.live ? LIVE_TTL_MS : FALLBACK_TTL_MS)) return cached.board;
  try {
    const response = await fetch(SOURCE, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!response.ok) throw new Error("portwatch");
    const board = parseBoard(await response.json());
    if (!board) throw new Error("portwatch");
    memory.portwatchBoard = { at: Date.now(), board };
    return board;
  } catch {
    const board = snapshot();
    memory.portwatchBoard = { at: Date.now(), board };
    return board;
  }
}
