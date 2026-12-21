export function cardSerial(seed: string, cardId: string) {
  let hash = 2166136261;
  for (const char of `${seed}:${cardId}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return ((hash >>> 0) % 9000 + 1000).toString();
}

export function formatCaptureDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
