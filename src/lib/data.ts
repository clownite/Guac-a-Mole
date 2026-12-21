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
};

export const CARDS: Card[] = [
  { id: "ps3", title: "PS3 bucata", blurb: "Come venne bucata la PS3", rarity: "leggendaria", youtube: "https://www.youtube.com/watch?v=KLFK0nb_GKQ", youtubeId: "KLFK0nb_GKQ", seconds: 663, hue: 312, glow: "#f000c8" },
  { id: "gta", title: "Storia di GTA", blurb: "Dagli inizi a GTA 6", rarity: "rara", youtube: "https://www.youtube.com/watch?v=tizYgukhBMw", youtubeId: "tizYgukhBMw", seconds: 1914, hue: 48, glow: "#f7ee00" },
  { id: "nintendo", title: "Nintendo e PlayStation", blurb: "Nata da un tradimento", rarity: "rara", youtube: "https://www.youtube.com/watch?v=-xTwaVupq3c", youtubeId: "-xTwaVupq3c", seconds: 823, hue: 8, glow: "#ff4d6d" },
  { id: "ac", title: "Assassin's Creed", blurb: "Ascesa e declino", rarity: "comune", youtube: "https://www.youtube.com/watch?v=HRUW-bw6hIg", youtubeId: "HRUW-bw6hIg", seconds: 1808, hue: 190, glow: "#d9fbff" },
  { id: "rdr", title: "Red Dead", blurb: "Da Revolver a RDR2", rarity: "comune", youtube: "https://www.youtube.com/watch?v=nIvyPjGqSaw", youtubeId: "nIvyPjGqSaw", seconds: 1278, hue: 24, glow: "#ff9a3c" },
  { id: "rockstar", title: "Rockstar Games", blurb: "Rockstar non ha inventato GTA", rarity: "rara", youtube: "https://www.youtube.com/watch?v=gBDTWIhgUs0", youtubeId: "gBDTWIhgUs0", seconds: 1414, hue: 56, glow: "#ff8a3d" },
  { id: "zelda", title: "Cronologia Zelda", blurb: "Fino a Tears of the Kingdom", rarity: "comune", youtube: "https://www.youtube.com/watch?v=KZ7MO0X5wXU", youtubeId: "KZ7MO0X5wXU", seconds: 1445, hue: 118, glow: "#7dffb3" },
  { id: "tes", title: "Elder Scrolls", blurb: "Da Arena a TES 6", rarity: "rara", youtube: "https://www.youtube.com/watch?v=LOdgXmjw7cA", youtubeId: "LOdgXmjw7cA", seconds: 3873, hue: 268, glow: "#b388ff" },
  { id: "fallout", title: "Fallout", blurb: "Dal primo gioco alla serie TV", rarity: "comune", youtube: "https://www.youtube.com/watch?v=KmmQZDXUfQ8", youtubeId: "KmmQZDXUfQ8", seconds: 733, hue: 78, glow: "#d6ff4a" },
  { id: "online", title: "Ultimi guerrieri", blurb: "Quando spengono i server", rarity: "leggendaria", youtube: "https://www.youtube.com/watch?v=zE_Hu_IWnJE", youtubeId: "zE_Hu_IWnJE", seconds: 558, hue: 176, glow: "#00e7ed" },
];

export type Question = {
  id: string;
  prompt: string;
  options: string[];
};

export const QUIZ: Question[] = [
  { id: "q1", prompt: "Come si chiama la mascotte avocado di Guach a Mole?", options: ["Guacha", "Pesto", "Nocciolo", "Mole"] },
  { id: "q2", prompt: "Cosa trovi soprattutto sul canale Telegram?", options: ["Solo meme", "Port, hack e mod appena escono", "Ricette", "Risultati di calcio"] },
  { id: "q3", prompt: "Quanto dura il documentario sulla PS3 bucata?", options: ["3 minuti", "11 minuti", "1 ora", "32 minuti"] },
  { id: "q4", prompt: "Qual è il motto del canale?", options: ["Play Hard", "Good Games. Good Stories.", "No Press", "Avocado Club"] },
  { id: "q5", prompt: "Nella classifica PortWatch del 21 dicembre, chi è in testa?", options: ["vodka", "larp-more-better", "PengVIn", "DarlingLucia"] },
];

export type Challenge = {
  id: string;
  prompt: string;
  options: string[];
};

export const CHALLENGE: Challenge[] = [
  { id: "c1", prompt: "Nello snapshot PortWatch del 21 dicembre, chi ha il punteggio più alto?", options: ["vodka", "PengVIn", "victory-bogdy"] },
  { id: "c2", prompt: "Nello stesso snapshot, chi fa più fps tra vodka e vodka-rdna?", options: ["vodka", "vodka-rdna", "Pari"] },
  { id: "c3", prompt: "Nello stesso snapshot, chi ha più tester tra i primi tre?", options: ["PengVIn", "vodka", "victory-bogdy"] },
];

export type ShopItem = {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  kind: "title" | "frame";
};

export const SHOP: ShopItem[] = [
  { id: "title-avocado", name: "Titolo Avocado", blurb: "Compari in classifica come Avocado.", cost: 40, kind: "title" },
  { id: "title-mole", name: "Guac a Mole", blurb: "Il nome del canale, accanto al tuo.", cost: 70, kind: "title" },
  { id: "title-re", name: "Re degli Avocadi", blurb: "Il titolo più giallo della League.", cost: 90, kind: "title" },
  { id: "title-strada", name: "Re della strada", blurb: "Per chi resta in testa tutta la settimana.", cost: 120, kind: "title" },
  { id: "frame-ciano", name: "Bordo ciano", blurb: "La carta di oggi prende il ciano.", cost: 55, kind: "frame" },
  { id: "frame-magenta", name: "Bordo magenta", blurb: "La carta di oggi prende il magenta.", cost: 55, kind: "frame" },
  { id: "frame-oro", name: "Bordo oro", blurb: "Un bordo giallo, come i Guac.", cost: 80, kind: "frame" },
  { id: "frame-avocado", name: "Bordo avocado", blurb: "Il bordo verde di Guacha.", cost: 110, kind: "frame" },
];

export const LINKS = {
  site: "https://guachamole95.github.io/",
  telegram: "https://t.me/guachamole95",
  youtube: "https://www.youtube.com/@GuachaMoleyt",
  portwatch: "https://portwatch-vi.xyz/",
};
