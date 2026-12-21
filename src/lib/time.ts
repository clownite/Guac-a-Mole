export function romeToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function romeWeek(now = new Date()): string {
  const today = romeToday(now);
  const [y, m, d] = today.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const day = new Date(utc).getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(utc + mondayOffset * 86400000);
  return monday.toISOString().slice(0, 10);
}

export function cleanName(raw: string): string {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, 24);
  return name.length >= 2 ? name : "Avocado";
}

export function cleanPlayerId(raw: string | null): string | null {
  if (!raw) return null;
  return /^[a-zA-Z0-9_-]{8,80}$/.test(raw) ? raw : null;
}
