export const SNAPSHOT_DATE = "21 dicembre 2026";

export type Build = {
  id: string;
  name: string;
  score: number;
  fps: number;
  testers: number;
};

export const BUILDS: Build[] = [
  { id: "penguin", name: "PengVIn", score: 97.2, fps: 36, testers: 170 },
  { id: "vodka", name: "vodka", score: 93.8, fps: 30.4, testers: 867 },
  { id: "victory-bogdy", name: "victory-bogdy", score: 93.3, fps: 30.2, testers: 159 },
  { id: "vodka-rdna", name: "vodka-rdna", score: 93.3, fps: 31.9, testers: 120 },
  { id: "larp-more-better", name: "larp-more-better", score: 93.1, fps: 28.3, testers: 91 },
  { id: "darlinglucia", name: "DarlingLucia", score: 92, fps: 26.6, testers: 40 },
];

export type Card = {
  id: string;
  title: string;
  blurb: string;
  rarity: "comune" | "rara" | "leggendaria";
  cost: number;
  youtube: string;
};

export const CARDS: Card[] = [
  { id: "ps3", title: "PS3 bucata", blurb: "Come venne bucata la PS3", rarity: "leggendaria", cost: 120, youtube: "https://www.youtube.com/watch?v=KLFK0nb_GKQ" },
  { id: "gta", title: "Storia di GTA", blurb: "Dagli inizi a GTA 6", rarity: "rara", cost: 70, youtube: "https://www.youtube.com/watch?v=tizYgukhBMw" },
  { id: "nintendo", title: "Nintendo e PlayStation", blurb: "Nata da un tradimento", rarity: "rara", cost: 70, youtube: "https://www.youtube.com/watch?v=-xTwaVupq3c" },
  { id: "ac", title: "Assassin's Creed", blurb: "Ascesa e declino", rarity: "comune", cost: 35, youtube: "https://www.youtube.com/watch?v=HRUW-bw6hIg" },
  { id: "rdr", title: "Red Dead", blurb: "Da Revolver a RDR2", rarity: "comune", cost: 35, youtube: "https://www.youtube.com/watch?v=nIvyPjGqSaw" },
  { id: "rockstar", title: "Rockstar Games", blurb: "Rockstar non ha inventato GTA", rarity: "rara", cost: 70, youtube: "https://www.youtube.com/watch?v=gBDTWIhgUs0" },
  { id: "zelda", title: "Cronologia Zelda", blurb: "Fino a Tears of the Kingdom", rarity: "comune", cost: 35, youtube: "https://www.youtube.com/watch?v=KZ7MO0X5wXU" },
  { id: "tes", title: "Elder Scrolls", blurb: "Da Arena a TES 6", rarity: "rara", cost: 70, youtube: "https://www.youtube.com/watch?v=LOdgXmjw7cA" },
  { id: "fallout", title: "Fallout", blurb: "Dal primo gioco alla serie TV", rarity: "comune", cost: 35, youtube: "https://www.youtube.com/watch?v=KmmQZDXUfQ8" },
  { id: "online", title: "Ultimi guerrieri", blurb: "Quando spengono i server", rarity: "leggendaria", cost: 120, youtube: "https://www.youtube.com/watch?v=zE_Hu_IWnJE" },
];

export type Question = {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
};

export const QUIZ: Question[] = [
  { id: "q1", prompt: "Come si chiama la mascotte avocado di Guach a Mole?", options: ["Guacha", "Pesto", "Nocciolo", "Mole"], answer: 0 },
  { id: "q2", prompt: "Cosa trovi soprattutto sul canale Telegram?", options: ["Solo meme", "Port, hack e mod appena escono", "Ricette", "Risultati di calcio"], answer: 1 },
  { id: "q3", prompt: "Quanto dura il documentario sulla PS3 bucata?", options: ["3 minuti", "11 minuti", "1 ora", "32 minuti"], answer: 1 },
  { id: "q4", prompt: "Qual è il motto del canale?", options: ["Play Hard", "Good Games. Good Stories.", "No Press", "Avocado Club"], answer: 1 },
  { id: "q5", prompt: "Nella classifica PortWatch del 21 dicembre, chi è in testa?", options: ["vodka", "larp-more-better", "PengVIn", "DarlingLucia"], answer: 2 },
];

export type Challenge = {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
};

export const CHALLENGE: Challenge[] = [
  { id: "c1", prompt: "Chi ha il punteggio più alto su PortWatch?", options: ["vodka", "PengVIn", "victory-bogdy"], answer: 1 },
  { id: "c2", prompt: "Chi fa più fps tra vodka e vodka-rdna?", options: ["vodka", "vodka-rdna", "Pari"], answer: 1 },
  { id: "c3", prompt: "Chi ha più tester tra i primi tre?", options: ["PengVIn", "vodka", "victory-bogdy"], answer: 1 },
];

export type ShopItem = {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  kind: "title" | "frame" | "pack";
};

export const SHOP: ShopItem[] = [
  { id: "title-avocado", name: "Titolo Avocado", blurb: "Compari in classifica come Avocado.", cost: 40, kind: "title" },
  { id: "title-re", name: "Re degli Avocadi", blurb: "Il titolo più giallo della League.", cost: 90, kind: "title" },
  { id: "frame-ciano", name: "Bordo ciano", blurb: "La tua carta profilo si illumina di ciano.", cost: 55, kind: "frame" },
  { id: "pack", name: "Pacchetto Guacha", blurb: "Una carta documentario a caso, se ne manca ancora una.", cost: 30, kind: "pack" },
];

export const SAMPLE_BOARD = [
  { name: "Nocchiolo", title: "Re degli Avocadi", week: 186 },
  { name: "ViceCityFan", title: "Avocado", week: 154 },
  { name: "PortWatchKid", title: null, week: 131 },
  { name: "ZeldaNotte", title: null, week: 98 },
  { name: "GuacSquad", title: "Avocado", week: 77 },
];

export const LINKS = {
  site: "https://guachamole95.github.io/",
  telegram: "https://t.me/guachamole95",
  youtube: "https://www.youtube.com/@GuachaMoleyt",
  portwatch: "https://portwatch-vi.xyz/",
};
