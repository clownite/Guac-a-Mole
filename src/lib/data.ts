export const SNAPSHOT_DATE = "21 dicembre 2026";

export type Build = {
  id: string;
  name: string;
  score: number;
  fps: number;
  testers: number;
};

export const BUILDS: Build[] = [
  { id: "penguin", name: "PengVIn", score: 97.2, fps: 35.9, testers: 172 },
  { id: "vodka", name: "vodka", score: 93.8, fps: 30.4, testers: 869 },
  { id: "victory-bogdy", name: "victory-bogdy", score: 93.3, fps: 30.2, testers: 159 },
  { id: "vodka-rdna", name: "vodka-rdna", score: 93.3, fps: 31.9, testers: 120 },
  { id: "larp-more-better", name: "larp-more-better", score: 93, fps: 28.2, testers: 94 },
  { id: "darlinglucia", name: "DarlingLucia", score: 92, fps: 26.6, testers: 40 },
];

export type Card = {
  id: string;
  title: string;
  blurb: string;
  rarity: "comune" | "rara" | "leggendaria";
  youtube: string;
  youtubeId: string;
  seconds: number;
  hue: number;
  glow: string;
  lore: string;
  atk: number;
  def: number;
  fruit?: "lemon" | "cherry" | "grape";
};

export const CARDS: Card[] = [
  { id: "ps3", title: "PS3 bucata", blurb: "Come venne bucata la PS3", rarity: "leggendaria", youtube: "https://www.youtube.com/watch?v=KLFK0nb_GKQ", youtubeId: "KLFK0nb_GKQ", seconds: 663, hue: 312, glow: "#f000c8", lore: "La console che nessuno doveva aprire.", atk: 2500, def: 1800 },
  { id: "gta", title: "Storia di GTA", blurb: "Dagli inizi a GTA 6", rarity: "rara", youtube: "https://www.youtube.com/watch?v=tizYgukhBMw", youtubeId: "tizYgukhBMw", seconds: 1914, hue: 48, glow: "#f7ee00", lore: "Dalla prima strada a GTA 6.", atk: 2100, def: 1700 },
  { id: "nintendo", title: "Nintendo e PlayStation", blurb: "Nata da un tradimento", rarity: "rara", youtube: "https://www.youtube.com/watch?v=-xTwaVupq3c", youtubeId: "-xTwaVupq3c", seconds: 823, hue: 8, glow: "#ff4d6d", lore: "Un patto rotto, nasce PlayStation.", atk: 2000, def: 1900 },
  { id: "ac", title: "Assassin's Creed", blurb: "Ascesa e declino", rarity: "comune", youtube: "https://www.youtube.com/watch?v=HRUW-bw6hIg", youtubeId: "HRUW-bw6hIg", seconds: 1808, hue: 190, glow: "#d9fbff", lore: "Il Credo sale e poi cade.", atk: 1700, def: 1500 },
  { id: "rdr", title: "Red Dead", blurb: "Da Revolver a RDR2", rarity: "comune", youtube: "https://www.youtube.com/watch?v=nIvyPjGqSaw", youtubeId: "nIvyPjGqSaw", seconds: 1278, hue: 24, glow: "#ff9a3c", lore: "Dal revolver al tramonto.", atk: 1600, def: 1800 },
  { id: "rockstar", title: "Rockstar Games", blurb: "Rockstar non ha inventato GTA", rarity: "rara", youtube: "https://www.youtube.com/watch?v=gBDTWIhgUs0", youtubeId: "gBDTWIhgUs0", seconds: 1414, hue: 56, glow: "#ff8a3d", lore: "GTA non nasce da Rockstar.", atk: 1900, def: 1600 },
  { id: "zelda", title: "Cronologia Zelda", blurb: "Fino a Tears of the Kingdom", rarity: "comune", youtube: "https://www.youtube.com/watch?v=KZ7MO0X5wXU", youtubeId: "KZ7MO0X5wXU", seconds: 1445, hue: 118, glow: "#7dffb3", lore: "Ogni regno, fino a Tears.", atk: 1500, def: 2000 },
  { id: "tes", title: "Elder Scrolls", blurb: "Da Arena a TES 6", rarity: "rara", youtube: "https://www.youtube.com/watch?v=LOdgXmjw7cA", youtubeId: "LOdgXmjw7cA", seconds: 3873, hue: 268, glow: "#b388ff", lore: "Da Arena fino a TES 6.", atk: 1800, def: 2200 },
  { id: "fallout", title: "Fallout", blurb: "Dal primo gioco alla serie TV", rarity: "comune", youtube: "https://www.youtube.com/watch?v=KmmQZDXUfQ8", youtubeId: "KmmQZDXUfQ8", seconds: 733, hue: 78, glow: "#d6ff4a", lore: "Dal primo rifugio alla serie TV.", atk: 1600, def: 2100 },
  { id: "online", title: "Ultimi guerrieri", blurb: "Quando spengono i server", rarity: "leggendaria", youtube: "https://www.youtube.com/watch?v=zE_Hu_IWnJE", youtubeId: "zE_Hu_IWnJE", seconds: 558, hue: 176, glow: "#00e7ed", lore: "I server si spengono, loro restano.", atk: 2200, def: 2400 },
];

export const FRUIT_CARDS: Card[] = [
  { id: "fruit-lemon", title: "Limone della porta", blurb: "Il primo frutto dietro la porta", rarity: "rara", youtube: "", youtubeId: "", seconds: 0, hue: 52, glow: "#f7ee00", lore: "Il limone esce quando la porta si apre.", atk: 1800, def: 1600, fruit: "lemon" },
  { id: "fruit-cherry", title: "Ciliegia della porta", blurb: "Il secondo frutto dietro la porta", rarity: "rara", youtube: "", youtubeId: "", seconds: 0, hue: 350, glow: "#ff4d6d", lore: "La ciliegia aspetta il secondo giro dei mondi.", atk: 1900, def: 1700, fruit: "cherry" },
  { id: "fruit-grape", title: "Uva della porta", blurb: "L'ultimo frutto dietro la porta", rarity: "leggendaria", youtube: "", youtubeId: "", seconds: 0, hue: 286, glow: "#c084fc", lore: "L'uva chiude la porta dopo il terzo giro.", atk: 2200, def: 2000, fruit: "grape" },
];

export function cardById(id: string) {
  return CARDS.find((card) => card.id === id) ?? FRUIT_CARDS.find((card) => card.id === id);
}

export function documentaryCount(owned: string[]) {
  const have = new Set(owned);
  return CARDS.filter((card) => have.has(card.id)).length;
}

export type ShopItem = {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  kind: "frame" | "ink";
};

export const FRAME_RANK = ["frame-album", "frame-avocado", "frame-oro", "frame-magenta", "frame-ciano"];

export type CardSet = {
  id: string;
  title: string;
  cards: string[];
};

export const CARD_SETS: CardSet[] = [
  { id: "console", title: "Custode delle console", cards: ["ps3", "nintendo"] },
  { id: "rockstar", title: "Cronista di Rockstar", cards: ["gta", "rdr", "rockstar"] },
  { id: "mondi", title: "Viaggiatore dei mondi", cards: ["zelda", "tes", "fallout"] },
  { id: "leggende", title: "Custode delle leggende", cards: ["ac", "online"] },
];

export const DECK_SIZE = 3;

export const ALBUM_TITLE = "Custode dell'album";
export const ALBUM_FRAME = "frame-album";

export function collectionTitle(owned: string[]) {
  const have = new Set(owned);
  if (CARDS.every((card) => have.has(card.id))) return ALBUM_TITLE;
  const done = CARD_SETS.filter((set) => set.cards.every((id) => have.has(id)));
  return done.at(-1)?.title ?? null;
}

export const INK_RANK = ["ink-avocado", "ink-oro", "ink-magenta", "ink-ciano", "ink-bianco"];

export function ownedFrame(cosmetics: string[], equipped?: string | null) {
  if (equipped && cosmetics.includes(equipped) && equipped.startsWith("frame-")) return equipped.slice("frame-".length);
  const id = FRAME_RANK.find((item) => cosmetics.includes(item));
  return id ? id.slice("frame-".length) : "";
}

export function ownedInk(cosmetics: string[], equipped?: string | null) {
  if (equipped && cosmetics.includes(equipped) && equipped.startsWith("ink-")) return equipped.slice("ink-".length);
  const id = INK_RANK.find((item) => cosmetics.includes(item));
  return id ? id.slice("ink-".length) : "";
}

export const SHOP: ShopItem[] = [
  { id: "frame-ciano", name: "Bordo ciano", blurb: "In classifica il tuo nome prende un bordo ciano, con un glow lento.", cost: 55, kind: "frame" },
  { id: "frame-magenta", name: "Bordo magenta", blurb: "In classifica il tuo nome prende un bordo magenta, con un glow lento.", cost: 55, kind: "frame" },
  { id: "frame-oro", name: "Bordo oro", blurb: "In classifica il tuo nome prende un bordo oro, con un glow lento.", cost: 80, kind: "frame" },
  { id: "frame-avocado", name: "Bordo avocado", blurb: "In classifica il tuo nome prende il bordo verde di Guacha, con un glow lento.", cost: 110, kind: "frame" },
  { id: "ink-ciano", name: "Nome ciano", blurb: "In classifica il tuo nome resta scritto in ciano.", cost: 40, kind: "ink" },
  { id: "ink-magenta", name: "Nome magenta", blurb: "In classifica il tuo nome resta scritto in magenta.", cost: 40, kind: "ink" },
  { id: "ink-oro", name: "Nome oro", blurb: "In classifica il tuo nome resta scritto in oro.", cost: 60, kind: "ink" },
  { id: "ink-avocado", name: "Nome avocado", blurb: "In classifica il tuo nome resta scritto nel verde di Guacha.", cost: 80, kind: "ink" },
  { id: "ink-bianco", name: "Nome bianco", blurb: "In classifica il tuo nome resta scritto in bianco.", cost: 35, kind: "ink" },
];

export const LINKS = {
  site: "https://guachamole95.github.io/",
  telegram: "https://t.me/guachamole95",
  youtube: "https://www.youtube.com/@GuachaMoleyt",
  portwatch: "https://portwatch-vi.xyz/",
};
