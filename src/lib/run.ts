export const STEP_MS = 1000 / 60;
export const ROOM_MS = 70000;
export const DAILY_ROOM_ID = 101;
export const DAILY_PRIZE = 4;
export const WORLD_COUNT = 10;
export const LEVELS_PER_WORLD = 10;
export const LAST_ROOM = WORLD_COUNT * LEVELS_PER_WORLD;

export const WORLD = {
  width: 360,
  height: 440,
  ground: 358,
  playerW: 54,
  playerH: 74,
  gravity: 1680,
  jump: -820,
  speed: 176,
  coyote: 0.1,
};

export type RoomInfo = {
  id: number;
  name: string;
  story: string;
  rule: string;
  boss: string | null;
};

export const ROOMS: RoomInfo[] = [
  { id: 1, name: "Orto di Guacha", story: "Guacha nasce tra le foglie. I Guac d'oro sono spariti dall'orto.", rule: "Nell'orto i Guac si avvicinano da soli quando Guacha passa vicino.", boss: null },
  { id: 2, name: "Sentiero dei noccioli", story: "Sul sentiero restano bucce e impronte piccole. Qualcuno è passato di corsa.", rule: "Sul sentiero i frutti camminano più svelti.", boss: null },
  { id: 3, name: "Serra viola", story: "Nella serra i frutti dormono. Si svegliano solo quando Guacha arriva vicino.", rule: "I frutti restano fermi finché Guacha non si avvicina.", boss: null },
  { id: 4, name: "Ponte dei Guac", story: "Sotto il ponte c'è il buio. Un salto corto non basta più.", rule: "Le assi del ponte tengono Guacha un attimo in più dopo il bordo.", boss: null },
  { id: 5, name: "Guardiano del nocciolo", story: "Il guardiano è un'arancia grande. Tiene la porta, salta e lancia un seme. Si batte saltandogli in testa, tre volte.", rule: "Al primo colpo carica. Al secondo fa salti leggeri. Al terzo si agita e lancia più semi.", boss: "Arancia" },
  { id: 6, name: "Notte dei semi", story: "Dopo il guardiano il sentiero è buio. I Guac gialli fanno da guida.", rule: "Al buio i Guac si vedono e si prendono solo da vicino.", boss: null },
  { id: 7, name: "Fiume lento", story: "Sul fiume ci sono pietre. Restare fermi le fa affondare.", rule: "Le pietre sul fiume affondano se Guacha ci resta sopra.", boss: null },
  { id: 8, name: "Collina del toast", story: "In cima il vento porta altri frutti. Restare fermi non serve.", rule: "Sulla collina il vento spinge Guacha, avanti e indietro.", boss: null },
  { id: 9, name: "Porta del frutteto", story: "Dietro la porta c'è il re. Prima bisogna arrivarci interi.", rule: "Davanti alla porta i frutti arrivano a coppie.", boss: null },
  { id: 10, name: "Re della buccia", story: "Il re è un grappolo d'uva grande. Ha chiuso il frutteto, salta e lancia un seme. Tre salti sulla testa, poi Guacha può tornare a casa.", rule: "Al primo colpo carica. Al secondo fa salti leggeri. Al terzo si agita e lancia più semi.", boss: "Uva" },
];

export const WATER_START = 430;
export const WATER_END = 1280;
export const WATER_SURFACE = 248;

export const DAILY_ROOM: RoomInfo = {
  id: DAILY_ROOM_ID,
  name: "Nuoto del giorno",
  story: "Oggi Guacha parte dalla sabbia, entra in acqua e nuota fino alla spiaggia. I pesci nuotano come i frutti degli altri livelli.",
  rule: "È gratis. In acqua Guacha nuota in avanti: su sale, giù scende. La bandiera sta sulla sabbia, fuori dall'acqua.",
  boss: null,
};

export function inWater(room: number, x: number) {
  return room === DAILY_ROOM_ID && x >= WATER_START && x <= WATER_END;
}

export type Gap = { x: number; w: number };
export type Pickup = { x: number; y: number; taken: boolean };
export type HeartDrop = { x: number; y: number; taken: boolean };
export type Fly = { x: number; y: number; taken: boolean };
export const MAX_HEARTS = 3;
export type Shot = { x: number; y: number; vx: number; vy: number; alive: boolean };
export type Foe = { x: number; dir: number; min: number; max: number; alive: boolean; awake: boolean; w: number; h: number; kind: number; behavior: number; cool: number; hidden: boolean; swim: boolean; swimY: number };
export type Stone = { x: number; w: number; stood: number; sink: number };
export type Block = { x: number; y: number; w: number; h: number; broken: boolean; brokenAt: number; prize: boolean };
export type RunInput = { t: number; key: "left" | "right" | "jump" | "down" | "dash"; down: boolean };
export const FOE_W = 42;
export const FOE_H = 50;
export const FRUIT_FILES = ["lemon", "strawberry", "orange", "grape", "banana", "cherry", "pear", "peach", "watermelon", "pineapple", "apple", "kiwi", "mango", "plum", "coconut", "blueberry", "melon", "apricot", "fig", "pomegranate"] as const;
export const FRUIT_COUNT = FRUIT_FILES.length;
export const FRUIT_GLOW = ["#f2d24a", "#ff5d7a", "#ff9a2e", "#c58cff", "#ffe08a", "#ff4d6d", "#b6e04a", "#ffb08a", "#ff4d5a", "#f0d24a", "#ff3b3b", "#c4a06a", "#ffc14a", "#b06cff", "#c9844a", "#4d6dff", "#f0c27a", "#ffb04a", "#b04dff", "#ff3d5a"];
const BOSS_FRUITS: [number, number][] = [
  [2, 3],
  [0, 5],
  [4, 1],
  [6, 7],
  [8, 9],
  [10, 11],
  [12, 13],
  [14, 15],
  [16, 17],
  [18, 19],
];
const BOSS_NAMES = ["Limone", "Fragola", "Arancia", "Uva", "Banana", "Ciliegia", "Pera", "Pesca", "Anguria", "Ananas", "Mela", "Kiwi", "Mango", "Prugna", "Cocco", "Mirtillo", "Melone", "Albicocca", "Fico", "Melograno"];
export const POLE_H = 188;

export function poleX(length: number) {
  return length - 108;
}

export type RunState = {
  seed: string;
  room: number;
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  coyote: number;
  face: number;
  camera: number;
  score: number;
  coins: number;
  alive: boolean;
  won: boolean;
  celebrate: number;
  left: boolean;
  right: boolean;
  length: number;
  gaps: Gap[];
  pickups: Pickup[];
  heartDrops: HeartDrop[];
  heartsTaken: number;
  foes: Foe[];
  foeShots: Shot[];
  stones: Stone[];
  fly: Fly | null;
  blocks: Block[];
  fall: number;
  hearts: number;
  invuln: number;
  safeX: number;
  jumpHeld: boolean;
  crouch: boolean;
  pound: boolean;
  dash: boolean;
  exitWalk: number;
  slide: number;
  slideMax: number;
  grabY: number;
  bell: boolean;
  flagDrop: number;
  arena: boolean;
  bossIntro: number;
  fight: boolean;
  bossCheer: number;
  boss: {
    x: number;
    dir: number;
    hits: number;
    alive: boolean;
    hurt: number;
    lift: number;
    vy: number;
    wait: number;
    hopIn: number;
    throwIn: number;
    shots: Shot[];
  } | null;
};

function hashSeed(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFrom(seed: string) {
  let a = hashSeed(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function worldOf(room: number) {
  if (room === DAILY_ROOM_ID || room < 1) return 1;
  return Math.min(WORLD_COUNT, Math.ceil(room / LEVELS_PER_WORLD));
}

export function levelOf(room: number) {
  if (room === DAILY_ROOM_ID || room < 1) return 1;
  return ((room - 1) % LEVELS_PER_WORLD) + 1;
}

export function roomId(world: number, level: number) {
  return (world - 1) * LEVELS_PER_WORLD + level;
}

export const WORLDS = [
  { id: 1, name: "Orto", place: "L'orto di Guacha" },
  { id: 2, name: "Spiaggia", place: "La spiaggia dei Guac" },
  { id: 3, name: "Grotta", place: "La grotta scura" },
  { id: 4, name: "Neve", place: "Le montagne innevate" },
  { id: 5, name: "Deserto", place: "Il deserto caldo" },
  { id: 6, name: "Bosco", place: "Il bosco fitto" },
  { id: 7, name: "Vulcano", place: "Il vulcano" },
  { id: 8, name: "Nuvole", place: "Le nuvole" },
  { id: 9, name: "Luna", place: "La luna" },
  { id: 10, name: "Castello", place: "Il castello" },
] as const;

const WORLD_LEVELS: Record<number, { names: string[]; rule: string; bosses: [string, string] }> = {
  2: {
    names: ["Riva", "Dune", "Molo", "Scogli", "Guardiano della riva", "Baia", "Relitto", "Faro", "Porto", "Re della marea"],
    rule: "Sulla spiaggia la sabbia tiene Guacha un attimo in più dopo il bordo.",
    bosses: ["Limone", "Ciliegia"],
  },
  3: {
    names: ["Ingresso", "Cunicolo", "Lago", "Cristalli", "Guardiano della grotta", "Buio", "Ponte di pietra", "Sala", "Porta", "Re del buio"],
    rule: "Nella grotta i Guac si vedono e si prendono solo da vicino.",
    bosses: ["Banana", "Fragola"],
  },
  4: {
    names: ["Neve bassa", "Pini", "Lago gelato", "Salita", "Guardiano della neve", "Tormenta", "Ghiaccio", "Cima", "Baita", "Re del gelo"],
    rule: "Sulla neve il vento spinge Guacha, piano.",
    bosses: ["Pera", "Pesca"],
  },
  5: {
    names: ["Sabbia", "Oasi", "Duna alta", "Rovine", "Guardiano del deserto", "Caldo", "Canyon", "Tempesta", "Porta", "Re del sole"],
    rule: "Nel deserto i frutti camminano più svelti.",
    bosses: ["Anguria", "Ananas"],
  },
  6: {
    names: ["Radura", "Felci", "Ruscello", "Querce", "Guardiano del bosco", "Ombra", "Ponte", "Tana", "Sentiero", "Re delle foglie"],
    rule: "Nel bosco i frutti restano fermi finché Guacha non si avvicina.",
    bosses: ["Mela", "Kiwi"],
  },
  7: {
    names: ["Pendio", "Cenere", "Lava", "Pietre", "Guardiano del vulcano", "Fumo", "Cratere", "Colata", "Porta", "Re del fuoco"],
    rule: "Sul vulcano le pietre affondano se Guacha ci resta sopra.",
    bosses: ["Mango", "Prugna"],
  },
  8: {
    names: ["Nuvola bassa", "Vento", "Arcobaleno", "Salto", "Guardiano delle nuvole", "Temporale", "Ponte d'aria", "Cima", "Porta", "Re del cielo"],
    rule: "Sulle nuvole Guacha resta un attimo in più dopo il bordo.",
    bosses: ["Cocco", "Mirtillo"],
  },
  9: {
    names: ["Polvere", "Cratere", "Ombra", "Salita", "Guardiano della luna", "Notte", "Pietre", "Faro", "Porta", "Re della luna"],
    rule: "Sulla luna il vento spinge Guacha, avanti e indietro.",
    bosses: ["Melone", "Albicocca"],
  },
  10: {
    names: ["Portone", "Cortile", "Mura", "Torre", "Guardiano del castello", "Sala", "Ponte", "Prigione", "Trono", "Re del castello"],
    rule: "Nel castello i frutti arrivano a coppie.",
    bosses: ["Fico", "Melograno"],
  },
};

function generatedRoom(room: number): RoomInfo {
  const world = worldOf(room);
  const level = levelOf(room);
  const spec = WORLD_LEVELS[world];
  const name = spec?.names[level - 1] ?? `Stanza ${level}`;
  const boss = level === 5 ? spec?.bosses[0] ?? "Frutto" : level === 10 ? spec?.bosses[1] ?? "Frutto" : null;
  return {
    id: room,
    name,
    story: boss
      ? `${name}. Un frutto grande tiene il passaggio. Si batte saltandogli in testa, tre volte.`
      : `${name}. ${WORLDS[world - 1]?.place ?? "Un mondo nuovo"}.`,
    rule: boss
      ? "Al primo colpo carica. Al secondo fa salti leggeri. Al terzo si agita e lancia più semi."
      : spec?.rule ?? "Attraversa il livello e arriva al palo.",
    boss,
  };
}

export function roomInfo(room: number) {
  if (room === DAILY_ROOM_ID) return DAILY_ROOM;
  if (room >= 1 && room <= 10) return ROOMS[room - 1] ?? ROOMS[0];
  if (room > 10 && room <= LAST_ROOM) return generatedRoom(room);
  return ROOMS[0];
}

export function bossSize(room: number) {
  return levelOf(room) >= 10 && room !== DAILY_ROOM_ID ? { w: 100, h: 132 } : { w: 86, h: 116 };
}

export function lossCost(room: number) {
  if (room === DAILY_ROOM_ID) return 0;
  return levelOf(room) >= 10 ? 3 : 2;
}

export function entryCost(room: number) {
  if (room === DAILY_ROOM_ID) return 0;
  return levelOf(room) >= 10 ? 3 : 2;
}

export function pickupRadius(room: number) {
  if (room === 1) return 46;
  if (room === 6 || worldOf(room) === 3) return 22;
  return 30;
}

export function coyoteFor(room: number) {
  if (room === 4) return 0.22;
  if (worldOf(room) === 2 || worldOf(room) === 8) return 0.18;
  return WORLD.coyote;
}

export function foeSpeed(room: number) {
  if (room === 2) return 74;
  if (room === 4) return 38;
  if (room === 6) return 36;
  if (room === 8) return 60;
  if (room === 9) return 56;
  if (room === 10) return 50;
  const world = worldOf(room);
  if (world === 5) return 68;
  if (world === 4 || world === 9) return 42;
  if (world === 2) return 52;
  if (world === 1) return 48;
  return 48 + Math.min(12, world);
}

export function windAt(room: number, t: number) {
  if (room === 8) return Math.sin(t * 0.65) * 54;
  if (room === DAILY_ROOM_ID) return 0;
  if (worldOf(room) === 4) return Math.sin(t * 0.55) * 28;
  if (worldOf(room) === 9) return Math.sin(t * 0.7) * 40;
  return 0;
}

export function bossSpeed(hits: number) {
  if (hits >= 2) return 112;
  if (hits >= 1) return 82;
  return 54;
}

export function bossHurt() {
  return 2;
}

export function bossFruit(room: number) {
  const pair = BOSS_FRUITS[Math.max(0, worldOf(room) - 1)] ?? BOSS_FRUITS[0];
  return levelOf(room) >= 10 && room !== DAILY_ROOM_ID ? pair[1] : pair[0];
}

export function bossFruitName(room: number) {
  return BOSS_NAMES[bossFruit(room)] ?? "Frutto";
}

function fruitFor(room: number, index: number) {
  return (worldOf(room) * 3 + levelOf(room) * 2 + index * 5) % FRUIT_COUNT;
}

function behaviorFor(room: number, index: number, total: number) {
  if (room === 1 || total < 2) return 0;
  if (index === total - 1) return (worldOf(room) + levelOf(room)) % 2 === 0 ? 2 : 1;
  if (index === 1 && levelOf(room) >= 4) return worldOf(room) % 2 === 0 ? 1 : 2;
  return 0;
}

function dressFoes(room: number, foes: Foe[]) {
  foes.forEach((item, index) => {
    item.kind = fruitFor(room, index);
    item.behavior = behaviorFor(room, index, foes.length);
    item.cool = 0.7 + (index % 3) * 0.3;
    item.hidden = false;
  });
}

function foe(x: number, min: number, max: number, awake: boolean, kind: number): Foe {
  return { x, dir: 1, min, max, alive: true, awake, w: FOE_W, h: FOE_H, kind: kind % FRUIT_COUNT, behavior: 0, cool: 1, hidden: false, swim: false, swimY: WORLD.ground };
}

const FOE_EDGE = 8;

function foeOverlapsGap(gaps: Gap[], foe: Foe) {
  const left = foe.x - FOE_EDGE;
  const right = foe.x + foe.w + FOE_EDGE;
  return gaps.some((gap) => right > gap.x + 1 && left < gap.x + gap.w - 1);
}

function foeSolidBounds(length: number, gaps: Gap[], foe: Foe) {
  let left = 18;
  let right = length - 18 - foe.w;
  for (const gap of gaps) {
    if (gap.x + gap.w <= foe.x - FOE_EDGE) left = Math.max(left, gap.x + gap.w + FOE_EDGE + 2);
    if (gap.x >= foe.x + foe.w + FOE_EDGE) right = Math.min(right, gap.x - foe.w - FOE_EDGE - 2);
  }
  return { left, right };
}

function foeFits(length: number, gaps: Gap[], foe: Foe, x: number) {
  if (x < 18 || x > length - 18 - foe.w) return false;
  return !foeOverlapsGap(gaps, { ...foe, x });
}

function keepFoeOnGround(length: number, gaps: Gap[], foe: Foe) {
  const span = Math.max(24, Math.abs(foe.max - foe.min) / 2);
  for (let guard = 0; guard < 8 && foeOverlapsGap(gaps, foe); guard += 1) {
    const gap = gaps.find((item) => foe.x + foe.w + FOE_EDGE > item.x + 1 && foe.x - FOE_EDGE < item.x + item.w - 1);
    if (!gap) break;
    const leftX = gap.x - foe.w - FOE_EDGE - 2;
    const rightX = gap.x + gap.w + FOE_EDGE + 2;
    const goLeft = Math.abs(foe.x - leftX) <= Math.abs(foe.x - rightX);
    foe.x = goLeft ? leftX : rightX;
    foe.dir = goLeft ? -1 : 1;
  }
  foe.x = Math.max(18, Math.min(length - 18 - foe.w, foe.x));
  const bounds = foeSolidBounds(length, gaps, foe);
  if (bounds.right - bounds.left < 2) {
    foe.min = foe.x;
    foe.max = foe.x;
    return;
  }
  foe.x = Math.max(bounds.left, Math.min(bounds.right, foe.x));
  const width = Math.min(bounds.right - bounds.left, Math.max(36, span * 2));
  let min = foe.x - width / 2;
  let max = foe.x + width / 2;
  if (min < bounds.left) {
    min = bounds.left;
    max = Math.min(bounds.right, min + width);
  }
  if (max > bounds.right) {
    max = bounds.right;
    min = Math.max(bounds.left, max - width);
  }
  foe.min = min;
  foe.max = max;
}

function stonesFor(gaps: Gap[]) {
  return gaps.map((gap) => {
    const w = Math.min(58, Math.max(46, gap.w - 22));
    return { x: gap.x + (gap.w - w) / 2, w, stood: 0, sink: 0 };
  });
}

type CoursePlan = {
  length: number;
  gaps: [number, number][];
  foes: { x: number; span: number; kind: number; asleep?: boolean }[];
  coins: [number, number][];
  fly: number;
};

const PLANS: Record<number, CoursePlan> = {
  1: {
    length: 2280,
    gaps: [[560, 86], [1040, 94], [1540, 90], [1960, 98]],
    foes: [
      { x: 150, span: 42, kind: 0 },
      { x: 310, span: 36, kind: 1 },
      { x: 760, span: 48, kind: 2 },
      { x: 1260, span: 40, kind: 4 },
      { x: 1760, span: 44, kind: 5 },
    ],
    coins: [[240, 36], [820, 36], [1320, 108], [1780, 36]],
    fly: 340,
  },
  2: {
    length: 2460,
    gaps: [[430, 78], [760, 84], [1120, 80], [1490, 88], [1880, 82], [2200, 90]],
    foes: [
      { x: 180, span: 50, kind: 4 },
      { x: 620, span: 34, kind: 5 },
      { x: 980, span: 40, kind: 0 },
      { x: 1340, span: 36, kind: 4 },
      { x: 1710, span: 42, kind: 5 },
      { x: 2060, span: 38, kind: 1 },
    ],
    coins: [[280, 36], [900, 108], [1600, 36], [2100, 108]],
    fly: 520,
  },
  3: {
    length: 2140,
    gaps: [[700, 92], [1380, 96]],
    foes: [
      { x: 220, span: 28, kind: 3, asleep: true },
      { x: 480, span: 30, kind: 2, asleep: true },
      { x: 980, span: 34, kind: 1, asleep: true },
      { x: 1180, span: 30, kind: 3, asleep: true },
      { x: 1680, span: 36, kind: 2, asleep: true },
    ],
    coins: [[320, 36], [860, 108], [1240, 36], [1760, 108]],
    fly: 560,
  },
  4: {
    length: 2380,
    gaps: [[500, 112], [980, 118], [1500, 114], [1980, 108]],
    foes: [
      { x: 240, span: 46, kind: 5 },
      { x: 760, span: 40, kind: 4 },
      { x: 1280, span: 44, kind: 0 },
      { x: 1780, span: 38, kind: 5 },
    ],
    coins: [[300, 108], [860, 108], [1360, 36], [1860, 108]],
    fly: 420,
  },
  5: {
    length: 2400,
    gaps: [[520, 90], [980, 96]],
    foes: [
      { x: 200, span: 40, kind: 2 },
      { x: 760, span: 36, kind: 0 },
      { x: 1180, span: 42, kind: 2 },
    ],
    coins: [[280, 36], [700, 108], [1120, 36]],
    fly: 860,
  },
  6: {
    length: 2420,
    gaps: [[610, 88], [1180, 100], [1760, 92]],
    foes: [
      { x: 260, span: 32, kind: 3 },
      { x: 860, span: 28, kind: 5 },
      { x: 1460, span: 34, kind: 3 },
      { x: 1980, span: 30, kind: 1 },
    ],
    coins: [[340, 36], [900, 108], [1500, 36], [2040, 108]],
    fly: 480,
  },
  7: {
    length: 2500,
    gaps: [[480, 100], [860, 108], [1260, 96], [1660, 110], [2080, 102]],
    foes: [
      { x: 220, span: 38, kind: 1 },
      { x: 700, span: 30, kind: 4 },
      { x: 1100, span: 34, kind: 1 },
      { x: 1500, span: 32, kind: 2 },
      { x: 1920, span: 36, kind: 4 },
    ],
    coins: [[300, 36], [780, 108], [1400, 36], [1880, 108]],
    fly: 390,
  },
  8: {
    length: 2560,
    gaps: [[540, 94], [980, 108], [1460, 90], [1920, 112], [2300, 86]],
    foes: [
      { x: 190, span: 52, kind: 0 },
      { x: 780, span: 46, kind: 2 },
      { x: 1240, span: 40, kind: 5 },
      { x: 1720, span: 48, kind: 0 },
      { x: 2140, span: 36, kind: 2 },
    ],
    coins: [[320, 108], [860, 36], [1320, 108], [1800, 36], [2200, 108]],
    fly: 640,
  },
  9: {
    length: 2600,
    gaps: [[500, 86], [920, 92], [1360, 88], [1800, 96], [2220, 90]],
    foes: [
      { x: 170, span: 30, kind: 3 },
      { x: 230, span: 28, kind: 5 },
      { x: 700, span: 26, kind: 1 },
      { x: 760, span: 26, kind: 4 },
      { x: 1140, span: 28, kind: 0 },
      { x: 1200, span: 28, kind: 2 },
      { x: 1600, span: 30, kind: 3 },
      { x: 1660, span: 28, kind: 5 },
      { x: 2040, span: 26, kind: 1 },
      { x: 2100, span: 26, kind: 4 },
    ],
    coins: [[280, 36], [800, 108], [1240, 36], [1680, 108], [2140, 36]],
    fly: 430,
  },
  10: {
    length: 2460,
    gaps: [[540, 94], [1020, 100]],
    foes: [
      { x: 210, span: 40, kind: 3 },
      { x: 780, span: 36, kind: 5 },
      { x: 1220, span: 42, kind: 4 },
    ],
    coins: [[300, 36], [740, 108], [1160, 36]],
    fly: 900,
  },
};

function jitter(rand: () => number, span: number) {
  return (rand() - 0.5) * span;
}

function courseFromPlan(seed: string, room: number, plan: CoursePlan, boss: boolean) {
  const rand = rngFrom(`${seed}:${room}`);
  const gaps = plan.gaps.map(([x, w], index) => ({
    x: Math.round(x + jitter(rand, 18)),
    w: Math.round(Math.min(142, Math.max(52, w + jitter(rand, 28) + (index % 3 === 0 ? -16 : index % 3 === 1 ? 18 : 0)))),
  }));
  const foes = plan.foes.map((item) => {
    const x = Math.round(item.x + jitter(rand, 12));
    const made = foe(x, x - item.span, x + item.span, !item.asleep, item.kind);
    keepFoeOnGround(plan.length, gaps, made);
    return made;
  });
  dressFoes(room, foes);
  const pickups = plan.coins.map(([x, lift]) => ({
    x: Math.round(x + jitter(rand, 10)),
    y: WORLD.ground - lift,
    taken: false,
  }));
  for (const gap of gaps) {
    pickups.push({ x: gap.x + gap.w * 0.5, y: WORLD.ground - 108, taken: false });
  }
  return {
    length: plan.length,
    gaps,
    pickups,
    foes,
    stones: room === 7 || worldOf(room) === 7 ? stonesFor(gaps) : [],
    fly: { x: plan.fly, y: WORLD.ground - 86, taken: false },
    blocks: blocksFor(room, plan.length, gaps),
    heartDrops: heartsFor(seed, room, plan.length, gaps),
    boss: boss
      ? { x: plan.length - 300, dir: -1, hits: 0, alive: true, hurt: 0, lift: 0, vy: 0, wait: 0.8, hopIn: 1.1, throwIn: 1.4, shots: [] }
      : null,
  };
}

function buildDaily(seed: string) {
  const rand = rngFrom(`${seed}:${DAILY_ROOM_ID}`);
  const length = 1680;
  const gaps: Gap[] = [];
  const pickups: Pickup[] = [
    { x: 180, y: WORLD.ground - 36, taken: false },
    { x: 320, y: WORLD.ground - 78, taken: false },
    { x: 560, y: WATER_SURFACE + 36, taken: false },
    { x: 740, y: WATER_SURFACE + 78, taken: false },
    { x: 920, y: WATER_SURFACE + 42, taken: false },
    { x: 1100, y: WATER_SURFACE + 70, taken: false },
    { x: 1420, y: WORLD.ground - 36, taken: false },
  ];
  const fish = (x: number, span: number, kind: number, depth: number, awake: boolean) => {
    const made = foe(x, x - span, x + span, awake, kind);
    made.swim = true;
    made.swimY = WATER_SURFACE + depth + rand() * 10;
    return made;
  };
  const foes: Foe[] = [
    foe(150, 120, 190, true, 1),
    fish(540, 46, 0, 52, true),
    fish(720, 40, 3, 86, true),
    fish(900, 52, 5, 48, false),
    fish(1080, 44, 2, 92, true),
  ];
  keepFoeOnGround(length, gaps, foes[0]);
  dressFoes(DAILY_ROOM_ID, foes);
  return {
    length,
    gaps,
    pickups,
    foes,
    stones: [],
    fly: { x: 360, y: WORLD.ground - 78, taken: false },
    blocks: blocksFor(DAILY_ROOM_ID, length, gaps),
    heartDrops: [
      { x: 260, y: WORLD.ground - 42, taken: false },
      { x: 860, y: WATER_SURFACE + 58, taken: false },
    ],
    boss: null,
  };
}

function solidSpot(length: number, gaps: Gap[], x: number) {
  const limit = Math.max(120, length - 430);
  let spot = Math.max(90, Math.min(limit, x));
  for (let guard = 0; guard < 8; guard += 1) {
    const gap = gaps.find((item) => spot > item.x - 28 && spot < item.x + item.w + 28);
    if (!gap) return spot;
    const after = gap.x + gap.w + 42;
    const before = gap.x - 42;
    spot = after <= limit ? after : Math.max(90, before);
  }
  return spot;
}

function heartsFor(seed: string, room: number, length: number, gaps: Gap[]): HeartDrop[] {
  const rand = rngFrom(`${seed}:cuori:${room}`);
  const fracs = room === DAILY_ROOM_ID ? [0.46] : [0.34, 0.7];
  return fracs.map((frac, index) => ({
    x: solidSpot(length, gaps, Math.round(length * frac + jitter(rand, 18))),
    y: WORLD.ground - (index % 2 === 0 ? 42 : 112),
    taken: false,
  }));
}

function blocksFor(room: number, length: number, gaps: Gap[]): Block[] {
  const groups = room === DAILY_ROOM_ID
    ? [{ x: 250, count: 2, lift: 0 }]
    : [
      { x: 230, count: 2, lift: 0 },
      { x: 640, count: 1, lift: 22 },
      { x: 980, count: 2, lift: 0 },
      { x: 1360, count: 1, lift: 16 },
      { x: 1700, count: 2, lift: 8 },
    ];
  const blocks: Block[] = [];
  for (const group of groups) {
    if (group.x > length - 460) continue;
    for (let i = 0; i < group.count; i += 1) {
      const x = group.x + i * 30;
      if (gaps.some((gap) => x + 28 > gap.x - 18 && x < gap.x + gap.w + 18)) continue;
      blocks.push({
        x,
        y: WORLD.ground - 128 - group.lift,
        w: 28,
        h: 28,
        broken: false,
        brokenAt: 0,
        prize: blocks.length % 2 === 0,
      });
    }
  }
  return blocks;
}

function planFor(room: number): CoursePlan {
  if (PLANS[room]) return PLANS[room];
  const world = worldOf(room);
  const level = levelOf(room);
  const rand = rngFrom(`world-plan:${room}`);
  const boss = level === 5 || level === 10;
  const length = 2100 + world * 40 + level * 36 + Math.round(rand() * 80);
  const gapCount = boss ? 2 : 3 + ((level + world) % 3);
  const gaps: [number, number][] = [];
  for (let i = 0; i < gapCount; i += 1) {
    const x = 420 + i * Math.round((length - 780) / gapCount) + Math.round(rand() * 30);
    const w = 54 + ((world + level + i * 3) % 6) * 14;
    gaps.push([x, w]);
  }
  const foes: CoursePlan["foes"] = [];
  const foeCount = boss ? 3 : 4 + (level % 3);
  for (let i = 0; i < foeCount; i += 1) {
    const x = 160 + i * Math.round((length - 520) / foeCount);
    const kind = (world + level + i) % 6;
    const asleep = world === 6 && level !== 5 && level !== 10;
    if (world === 10 && !boss && i % 2 === 0) {
      foes.push({ x, span: 26, kind, asleep });
      foes.push({ x: x + 56, span: 24, kind: (kind + 2) % 6, asleep });
    } else {
      foes.push({ x, span: 28 + (i % 3) * 6, kind, asleep });
    }
  }
  const coins: [number, number][] = [
    [260, 36],
    [Math.round(length * 0.38), level % 2 === 0 ? 108 : 36],
    [Math.round(length * 0.62), 108],
    [Math.round(length * 0.82), 36],
  ];
  return { length, gaps, foes, coins, fly: boss ? 820 : 340 + level * 28 };
}

export function buildRoom(seed: string, room: number) {
  const info = roomInfo(room);
  if (info.id === DAILY_ROOM_ID) return buildDaily(seed);
  const plan = planFor(info.id);
  return courseFromPlan(seed, info.id, plan, Boolean(info.boss));
}

export function createRun(seed: string, room: number): RunState {
  const course = buildRoom(seed, room);
  return {
    seed,
    room: roomInfo(room).id,
    t: 0,
    x: 36,
    y: WORLD.ground,
    vx: 0,
    vy: 0,
    grounded: true,
    coyote: 0,
    face: 1,
    camera: 0,
    score: 0,
    coins: 0,
    alive: true,
    won: false,
    celebrate: 0,
    left: false,
    right: false,
    length: course.length,
    gaps: course.gaps,
    pickups: course.pickups,
    heartDrops: course.heartDrops,
    heartsTaken: 0,
    foes: course.foes,
    foeShots: [],
    stones: course.stones,
    fly: course.fly,
    blocks: course.blocks,
    fall: 0,
    hearts: 1,
    invuln: 0,
    safeX: 36,
    jumpHeld: false,
    crouch: false,
    pound: false,
    dash: false,
    exitWalk: 0,
    slide: 0,
    slideMax: 0,
    grabY: WORLD.ground,
    bell: false,
    flagDrop: 0,
    arena: false,
    bossIntro: 0,
    fight: false,
    bossCheer: 0,
    boss: course.boss,
  };
}

function arenaViewLocked(state: RunState) {
  return Boolean(state.arena && state.x >= arenaStart(state.length) + 22);
}

function playerLeft(state: RunState) {
  const edge = state.camera + 20;
  if (arenaViewLocked(state)) return Math.max(edge, arenaStart(state.length) + 22);
  return Math.max(16, edge);
}

function playerRight(state: RunState) {
  return state.arena ? state.length - 22 : state.length - 16;
}

function clampPlayer(state: RunState) {
  state.x = Math.max(playerLeft(state), Math.min(playerRight(state), state.x));
}

function followCamera(state: RunState) {
  const end = Math.max(0, state.length - WORLD.width);
  const follow = Math.max(0, Math.min(end, state.x - 110));
  if (arenaViewLocked(state)) {
    if (state.camera < end) state.camera = Math.min(end, state.camera + 3.2);
    return;
  }
  state.camera = Math.max(state.camera, follow);
}

function recover(state: RunState) {
  state.x = arenaViewLocked(state) ? Math.max(state.safeX, arenaStart(state.length) + 22) : state.safeX;
  clampPlayer(state);
  state.y = WORLD.ground;
  state.vx = 0;
  state.vy = 0;
  state.grounded = true;
  state.coyote = 0;
}

function restartRoom(state: RunState) {
  const fresh = createRun(state.seed, state.room);
  const t = state.t;
  Object.assign(state, fresh);
  state.t = t;
}

function startFall(state: RunState) {
  state.fall = 2;
  state.vy = 220;
  state.grounded = false;
}

function shotToward(fromX: number, fromY: number, toX: number, toY: number, speed: number) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  return { vx: (dx / len) * speed, vy: (dy / len) * speed };
}

function hurt(state: RunState) {
  if (state.invuln > 0 || state.fall > 0) return false;
  const winged = Boolean(state.fly?.taken);
  if (state.fly) state.fly.taken = false;
  if (winged) {
    if (state.hearts > 0) state.hearts -= 1;
    state.invuln = 1.5;
    recover(state);
    return true;
  }
  if (state.hearts > 1) {
    state.hearts -= 1;
    state.invuln = 1.5;
    recover(state);
    return true;
  }
  state.hearts = 0;
  startFall(state);
  return true;
}

function beginBossExit(state: RunState) {
  if (state.boss) state.boss.alive = false;
  state.score += 40;
  state.exitWalk = 0.001;
  state.bossCheer = 0;
  state.arena = false;
  state.fight = false;
}

function offstage(state: RunState) {
  return state.x - state.camera > WORLD.width + 36;
}

function stepExitWalk(state: RunState, dt: number) {
  state.left = false;
  state.right = true;
  state.face = 1;
  state.crouch = false;
  state.pound = false;
  state.vx = WORLD.speed * 0.92;
  state.x += state.vx * dt;
  state.y = WORLD.ground;
  state.vy = 0;
  state.grounded = true;
  state.exitWalk += dt;
}

function stoneUnder(state: RunState, worldX: number) {
  return state.stones.find((stone) => stone.sink < 26 && worldX > stone.x + 2 && worldX < stone.x + stone.w - 2) ?? null;
}

function solidUnder(state: RunState, worldX: number) {
  if (worldX < 8 || worldX > state.length - 8) return true;
  if (stoneUnder(state, worldX)) return true;
  return !state.gaps.some((gap) => worldX > gap.x + 2 && worldX < gap.x + gap.w - 2);
}

export function arenaStart(length: number) {
  return Math.max(0, length - WORLD.width);
}

function feetOnBlock(state: RunState, block: { x: number; w: number }) {
  const half = WORLD.playerW * 0.38;
  return state.x + half > block.x && state.x - half < block.x + block.w;
}

function blockPlatform(state: RunState, _x: number, feet: number) {
  return state.blocks.find((block) => !block.broken && feetOnBlock(state, block) && Math.abs(feet - block.y) <= 3) ?? null;
}

function breakBlock(state: RunState, block: Block) {
  if (block.broken) return;
  block.broken = true;
  block.brokenAt = state.t;
  state.score += 8;
  if (block.prize) {
    state.coins += 1;
    state.score += 10;
  }
}

function landPound(state: RunState, previousY: number) {
  for (const block of state.blocks) {
    if (block.broken) continue;
    if (!feetOnBlock(state, block)) continue;
    if (previousY <= block.y + 8 && state.y >= block.y) {
      breakBlock(state, block);
      state.y = block.y;
      state.vy = 40;
      state.grounded = false;
      return true;
    }
  }
  return false;
}

function landOnBlock(state: RunState, previousY: number) {
  if (state.vy < 0) return false;
  for (const block of state.blocks) {
    if (block.broken) continue;
    if (!feetOnBlock(state, block)) continue;
    if (previousY <= block.y + 2 && state.y >= block.y) {
      state.y = block.y;
      state.vy = 0;
      state.grounded = true;
      state.coyote = 0;
      return true;
    }
  }
  return false;
}

function bumpBlocks(state: RunState, bodyX: number, bodyY: number, bodyH: number) {
  const width = WORLD.playerW * 0.7;
  for (const block of state.blocks) {
    if (block.broken) continue;
    if (!overlaps(bodyX, bodyY, width, bodyH, block.x, block.y, block.w, block.h)) continue;
    const standing = state.grounded && Math.abs(state.y - block.y) <= 3;
    if (standing) continue;
    if (state.pound && state.vy > 0 && state.y >= block.y - 4 && state.y <= block.y + block.h) {
      breakBlock(state, block);
      state.vy = 60;
      state.grounded = false;
      continue;
    }
    if (state.vy < 0 && bodyY <= block.y + block.h && bodyY + 10 >= block.y) {
      breakBlock(state, block);
      state.vy = 90;
      state.y = block.y + block.h + bodyH;
      state.grounded = false;
      continue;
    }
    if (state.y > block.y + 6 && state.y < block.y + block.h + bodyH - 4) {
      if (state.x < block.x + block.w / 2) state.x = block.x - WORLD.playerW * 0.35 - 1;
      else state.x = block.x + block.w + WORLD.playerW * 0.35 + 1;
    }
  }
}

function foeOverGap(state: RunState, foe: Foe) {
  return foeOverlapsGap(state.gaps, foe);
}

function overlaps(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function applyInput(state: RunState, input: RunInput) {
  if (state.exitWalk > 0) return;
  if (input.key === "left") state.left = input.down;
  if (input.key === "right") state.right = input.down;
  if (input.key === "dash") state.dash = input.down;
  if (input.key === "down") {
    state.crouch = input.down;
    if (input.down && !state.grounded && state.alive && !state.won && !inWater(state.room, state.x)) {
      state.pound = true;
      state.vy = Math.max(state.vy, 640);
    }
  }
  if (input.key === "jump") state.jumpHeld = input.down;
  if (input.key === "jump" && input.down && state.alive && !state.won) {
    if (inWater(state.room, state.x)) {
      state.vy = -280;
      state.grounded = false;
      state.pound = false;
      return;
    }
    if ((state.grounded || state.coyote > 0) && !state.crouch) {
      state.vy = WORLD.jump;
      state.grounded = false;
      state.coyote = 0;
      state.pound = false;
    }
  }
}

export function stepRun(state: RunState) {
  if (!state.alive) return;
  const dt = STEP_MS / 1000;
  state.t += dt;
  if (state.slide > 0) {
    state.slide = Math.max(0, state.slide - dt);
    const span = Math.max(0.001, state.slideMax);
    const done = 1 - state.slide / span;
    state.x = poleX(state.length);
    state.y = state.grabY + (WORLD.ground - state.grabY) * Math.min(1, done);
    state.vy = 0;
    state.grounded = state.slide <= 0;
    state.flagDrop = Math.min(1, done);
    if (state.slide <= 0) {
      state.y = WORLD.ground;
      state.celebrate = 3;
      state.flagDrop = 1;
    }
    followCamera(state);
    return;
  }
  if (state.celebrate > 0) {
    state.celebrate = Math.max(0, state.celebrate - dt);
    state.y = WORLD.ground - Math.abs(Math.sin(state.celebrate * 9)) * 14;
    state.flagDrop = 1;
    return;
  }
  if (state.won) {
    if (!offstage(state) && state.exitWalk < 8) {
      if (state.exitWalk <= 0) state.exitWalk = 0.001;
      stepExitWalk(state, dt);
      if (offstage(state) || state.exitWalk >= 8) {
        state.exitWalk = 0;
        state.vx = 0;
      }
    }
    return;
  }

  if (state.exitWalk > 0) {
    state.arena = false;
    stepExitWalk(state, dt);
    if (offstage(state) || state.exitWalk >= 8) {
      state.won = true;
      state.vx = 0;
      state.exitWalk = 0;
      state.score += 20;
    }
    return;
  }

  if (state.fall > 0) {
    state.fall = Math.max(0, state.fall - dt);
    state.vy = 36;
    state.y = Math.min(WORLD.height - 10, state.y + state.vy * dt);
    state.grounded = false;
    followCamera(state);
    if (state.fall <= 0) restartRoom(state);
    return;
  }

  if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
  const swimming = inWater(state.room, state.x);
  const crouched = state.crouch && state.grounded && !swimming;
  const move = crouched ? 0 : (state.right ? 1 : 0) - (state.left ? 1 : 0);
  const pace = WORLD.speed * (state.dash ? 1.28 : 1);
  if (swimming) {
    state.vx = pace * 0.78 + move * pace * 0.22;
    state.face = 1;
    state.pound = false;
    state.grounded = false;
  } else {
    state.vx = state.pound ? 0 : move * pace;
    if (move !== 0) state.face = move;
  }
  state.x += state.vx * dt;
  const wind = swimming ? 0 : windAt(state.room, state.t);
  if (wind !== 0) state.x += wind * dt;
  if (state.boss?.alive && state.x >= arenaStart(state.length) + 12) state.arena = true;
  if (state.boss?.alive && !state.fight) {
    if (state.bossIntro <= 0 && state.x >= state.boss.x - 150) {
      state.bossIntro = 3;
      state.safeX = Math.min(state.x, state.boss.x - 78);
    }
    if (state.bossIntro > 0) {
      state.bossIntro = Math.max(0, state.bossIntro - dt);
      state.vx = 0;
      state.x = state.safeX;
      state.left = false;
      state.right = false;
      if (state.bossIntro <= 0) {
        state.fight = true;
      }
    }
  }
  clampPlayer(state);

  const crouchedNow = state.crouch && state.grounded;
  bumpBlocks(state, state.x - WORLD.playerW * 0.35, state.y - (crouchedNow ? WORLD.playerH * 0.58 : WORLD.playerH), crouchedNow ? WORLD.playerH * 0.58 : WORLD.playerH);
  clampPlayer(state);

  const foot = state.x;
  const stone = stoneUnder(state, foot);
  const platform = blockPlatform(state, foot, state.y);
  const supported = Boolean(platform) || solidUnder(state, foot);
  if (state.grounded && !supported) {
    state.grounded = false;
    state.coyote = coyoteFor(state.room);
    state.vy = 30;
  }
  if (inWater(state.room, state.x)) {
    state.grounded = false;
    state.pound = false;
    if (state.crouch) state.vy += 520 * dt;
    else if (!state.jumpHeld) state.vy += 280 * dt;
    state.vy *= 0.98;
    state.y += state.vy * dt;
    const floor = WORLD.ground - 34;
    const ceiling = WATER_SURFACE + WORLD.playerH * 0.42;
    if (state.y > floor) {
      state.y = floor;
      state.vy = Math.min(0, state.vy);
    }
    if (state.y < ceiling) {
      state.y = ceiling;
      state.vy = Math.max(0, state.vy);
    }
  } else if (!state.grounded) {
    const previousY = state.y;
    if (state.pound) state.vy = Math.max(state.vy + WORLD.gravity * dt, 780);
    else state.vy += WORLD.gravity * dt;
    if (state.fly?.taken && state.jumpHeld && state.vy > 86 && !state.pound) state.vy = 86;
    state.y += state.vy * dt;
    if (state.coyote > 0) state.coyote = Math.max(0, state.coyote - dt);
    if (state.pound && landPound(state, previousY)) {
      state.pound = false;
    } else if (!landOnBlock(state, previousY) && state.vy >= 0 && state.y >= WORLD.ground && solidUnder(state, state.x)) {
      state.y = WORLD.ground;
      state.vy = 0;
      state.grounded = true;
      state.pound = false;
    }
  } else if (platform) {
    state.y = platform.y;
    state.pound = false;
  } else {
    state.y = WORLD.ground;
    state.pound = false;
  }

  if (state.grounded && stone && stoneUnder(state, state.x) === stone) {
    stone.stood += dt;
    if (stone.stood > 0.42) stone.sink += 52 * dt;
  }

  if (!inWater(state.room, state.x) && state.y > WORLD.ground + 48) {
    startFall(state);
    return;
  }

  const bodyH = crouched ? WORLD.playerH * 0.58 : WORLD.playerH;
  const bodyX = state.x - WORLD.playerW * 0.35;
  const bodyY = state.y - bodyH;

  bumpBlocks(state, bodyX, bodyY, bodyH);
  clampPlayer(state);

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    if (!foe.awake) {
      if (Math.abs(foe.x - state.x) < 150) foe.awake = true;
      else continue;
    }
    const sees = Math.abs(state.x - (foe.x + foe.w / 2)) < 168 && state.fall <= 0 && state.y < WORLD.ground + 8;
    const reach = state.x - (foe.x + foe.w / 2);
    const introHold = state.bossIntro > 0 && !state.fight;
    if (foe.swim) {
      foe.hidden = false;
      if (sees && Math.abs(reach) > 8) foe.dir = reach < 0 ? -1 : 1;
      const next = foe.x + foe.dir * foeSpeed(state.room) * (sees ? 1.05 : 0.7) * dt;
      if (next > foe.min && next < foe.max) foe.x = next;
      else foe.dir *= -1;
      foe.swimY = WATER_SURFACE + 64 + Math.sin(state.t * 2.2 + foe.x * 0.02) * 28;
      if (foe.behavior === 1) {
        foe.cool -= dt;
        if (foe.cool <= 0 && Math.abs(state.x - (foe.x + foe.w / 2)) < 240) {
          const fromX = foe.x + foe.w / 2;
          const fromY = foe.swimY - foe.h * 0.62;
          const aim = shotToward(fromX, fromY, state.x, state.y - WORLD.playerH * 0.42, 168);
          state.foeShots.push({
            x: fromX,
            y: fromY,
            vx: aim.vx,
            vy: aim.vy,
            alive: true,
          });
          foe.cool = 1.8;
        }
      }
      const fishTop = foe.swimY - foe.h;
      const fishHit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, bodyH, foe.x, fishTop, foe.w, foe.h);
      if (!fishHit) continue;
      if (state.vy > 40 && state.y <= fishTop + 22) {
        foe.alive = false;
        state.vy = -220;
        state.grounded = false;
        state.score += 15;
      } else if (hurt(state)) return;
      continue;
    }
    if (introHold) {
      foe.hidden = false;
    } else if (foe.behavior === 2) {
      const looking = (foe.x + foe.w / 2 - state.x) * state.face > 8;
      foe.hidden = !looking;
      if (!looking) {
        foe.dir = state.x < foe.x + foe.w / 2 ? -1 : 1;
        const next = foe.x + foe.dir * foeSpeed(state.room) * 1.05 * dt;
        if (foeFits(state.length, state.gaps, foe, next)) foe.x = next;
      }
    } else {
      if (sees && Math.abs(reach) > 8) foe.dir = reach < 0 ? -1 : 1;
      const next = foe.x + foe.dir * foeSpeed(state.room) * (sees ? 1.15 : 1) * dt;
      const holding = (sees && Math.abs(reach) <= 8) || (!sees && foe.max - foe.min < 2);
      if (!holding && !sees) {
        let target = next;
        if (target < foe.min) {
          target = foe.min;
          foe.dir = 1;
        } else if (target > foe.max) {
          target = foe.max;
          foe.dir = -1;
        }
        if (foeFits(state.length, state.gaps, foe, target)) foe.x = target;
        else foe.dir *= -1;
      } else if (!holding && foeFits(state.length, state.gaps, foe, next)) {
        foe.x = next;
      }
      if (foe.behavior === 1) {
        foe.cool -= dt;
        if (foe.cool <= 0 && Math.abs(state.x - (foe.x + foe.w / 2)) < 240) {
          const fromX = foe.x + foe.w / 2;
          const fromY = WORLD.ground - foe.h * 0.62;
          const aim = shotToward(fromX, fromY, state.x, state.y - WORLD.playerH * 0.42, 176);
          state.foeShots.push({
            x: fromX,
            y: fromY,
            vx: aim.vx,
            vy: aim.vy,
            alive: true,
          });
          foe.cool = 1.8;
        }
      }
    }
    if (foeOverGap(state, foe)) keepFoeOnGround(state.length, state.gaps, foe);
    const hit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, bodyH, foe.x, WORLD.ground - foe.h, foe.w, foe.h);
    if (!hit) continue;
    if (state.y <= WORLD.ground - foe.h + 24) {
      foe.alive = false;
      state.vy = WORLD.jump * 0.42;
      state.grounded = false;
      state.y = Math.min(state.y, WORLD.ground - foe.h);
      state.score += 15;
    } else {
      if (hurt(state)) return;
    }
  }

  for (const shot of state.foeShots) {
    if (!shot.alive) continue;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.y > WORLD.ground + 8 || shot.y < -24 || shot.x < 8 || shot.x > state.length - 8) shot.alive = false;
    const shotHit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, bodyH, shot.x - 8, shot.y - 8, 16, 16);
    if (!shotHit) continue;
    if (state.vy > 0 && state.y < shot.y + 12) {
      shot.alive = false;
      state.vy = WORLD.jump * 0.35;
      state.grounded = false;
      state.score += 8;
    } else {
      shot.alive = false;
      if (hurt(state)) return;
    }
  }

  if (state.boss?.alive && state.fight) {
    const boss = state.boss;
    if (boss.hurt > 0) {
      boss.hurt = Math.max(0, boss.hurt - dt);
      boss.lift = 0;
      boss.vy = 0;
      if (boss.hurt <= 0 && boss.hits >= 3) beginBossExit(state);
    } else if (boss.hits >= 3) {
      beginBossExit(state);
    } else {
      const sizeNow = bossSize(state.room);
      const left = arenaStart(state.length) + 18;
      const right = state.length - sizeNow.w - 18;
      boss.wait -= dt;
      const bossMid = boss.x + sizeNow.w * 0.5;
      const gap = state.x - bossMid;
      boss.dir = gap < 0 ? -1 : 1;
      const chase = boss.hits >= 2 ? 148 : boss.hits >= 1 ? 124 : 96;
      if (Math.abs(gap) > 16) boss.x += boss.dir * chase * dt;
      boss.hopIn -= dt;
      const playerAir = !state.grounded && state.fall <= 0;
      if (boss.hits <= 0) {
        if (boss.lift <= 0 && boss.hopIn <= 0) {
          boss.vy = playerAir || Math.abs(gap) < 90 ? -320 : -280;
          boss.hopIn = playerAir ? 0.95 : 1.25;
        }
      } else if (boss.hits === 1) {
        if (boss.lift <= 0 && boss.hopIn <= 0) {
          boss.vy = playerAir ? -280 : -250;
          boss.hopIn = Math.abs(gap) < 70 ? 0.72 : 0.98;
        }
      } else if (boss.lift <= 0 && boss.hopIn <= 0) {
        boss.vy = -230;
        boss.hopIn = 0.34;
      }
      if (boss.x < left) {
        boss.x = left;
        boss.dir = 1;
      } else if (boss.x > right) {
        boss.x = right;
        boss.dir = -1;
      }
      if (boss.lift > 0 || boss.vy < 0) {
        boss.vy += WORLD.gravity * (boss.hits >= 2 ? 0.72 : 1) * dt;
        boss.lift = Math.max(0, boss.lift - boss.vy * dt);
        if (boss.lift <= 0) {
          boss.lift = 0;
          boss.vy = 0;
        }
      }
      boss.throwIn -= dt;
      if (boss.throwIn <= 0) {
        const dir = state.x < boss.x ? -1 : 1;
        const shots = boss.hits >= 2 ? 2 : 1;
        for (let shot = 0; shot < shots; shot += 1) {
          boss.shots.push({
            x: boss.x + sizeNow.w * 0.5,
            y: WORLD.ground - sizeNow.h * 0.55 - boss.lift,
            vx: dir * (boss.hits >= 2 ? 176 : boss.hits >= 1 ? 168 : 120),
            vy: -240 - shot * 40,
            alive: true,
          });
        }
        boss.throwIn = boss.hits >= 2 ? 0.72 : boss.hits >= 1 ? 1.05 : 1.7;
      }
    }
    if (boss.alive) {
      const size = bossSize(state.room);
      const bw = size.w;
      const bh = boss.hurt > 0 ? size.h * 0.42 : size.h;
      const bossTop = WORLD.ground - bh - boss.lift;
      const hit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, bodyH, boss.x, bossTop, bw, bh);
      if (hit && boss.hurt <= 0) {
        if (state.y <= bossTop + 28) {
          boss.hits += 1;
          boss.hurt = bossHurt();
          state.vy = WORLD.jump * 0.62;
          state.grounded = false;
          state.score += 25;
        } else {
          if (hurt(state)) return;
        }
      }
      if (boss.hurt <= 0) {
        for (const shot of boss.shots) {
          if (!shot.alive) continue;
          shot.vy += WORLD.gravity * dt;
          shot.x += shot.vx * dt;
          shot.y += shot.vy * dt;
          if (shot.y > WORLD.ground + 20 || shot.x < arenaStart(state.length) || shot.x > state.length - 12) shot.alive = false;
          const shotHit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, bodyH, shot.x - 8, shot.y - 8, 16, 16);
          if (!shotHit) continue;
          if (state.vy > 0 && state.y < shot.y + 10) {
            shot.alive = false;
            state.vy = WORLD.jump * 0.4;
            state.grounded = false;
            state.score += 12;
          } else {
            shot.alive = false;
            if (hurt(state)) return;
          }
        }
      }
    }
  }

  const reach = pickupRadius(state.room);
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const dx = pickup.x - state.x;
    const dy = pickup.y - (state.y - WORLD.playerH * 0.45);
    if (dx * dx + dy * dy < reach * reach) {
      pickup.taken = true;
      state.coins += 1;
      state.score += 10;
    }
  }

  for (const heart of state.heartDrops) {
    if (heart.taken || state.hearts >= MAX_HEARTS) continue;
    const dx = heart.x - state.x;
    const dy = heart.y - (state.y - WORLD.playerH * 0.45);
    if (dx * dx + dy * dy < 34 * 34) {
      heart.taken = true;
      state.hearts = Math.min(MAX_HEARTS, state.hearts + 1);
      state.heartsTaken += 1;
    }
  }

  if (state.fly && !state.fly.taken) {
    const dx = state.fly.x - state.x;
    const dy = state.fly.y - (state.y - WORLD.playerH * 0.45);
    if (dx * dx + dy * dy < 34 * 34) {
      state.fly.taken = true;
      state.score += 20;
    }
  }

  if (state.grounded && solidUnder(state, state.x)) state.safeX = state.x;

  const pole = poleX(state.length);
  const bossBlocking = Boolean(state.boss) || state.bossCheer > 0 || state.exitWalk > 0;
  if (!bossBlocking && Math.abs(state.x - pole) < 18 && state.y <= WORLD.ground + 2 && state.y >= WORLD.ground - POLE_H - 10) {
    const height = WORLD.ground - state.y;
    state.grabY = Math.min(WORLD.ground, state.y);
    state.slideMax = 0.72 + Math.min(0.7, height / 220);
    state.slide = state.slideMax;
    state.won = true;
    state.vx = 0;
    state.vy = 0;
    state.x = pole;
    state.bell = height > POLE_H * 0.62;
    state.score += 20 + Math.floor(height / 8) + (state.bell ? 40 : 0);
    followCamera(state);
    return;
  }

  followCamera(state);
  clampPlayer(state);
  state.score = Math.max(state.score, state.coins * 10 + Math.floor(state.x / 40));
}

export function cleanInputs(raw: unknown): RunInput[] | null {
  if (!Array.isArray(raw) || raw.length > 1400) return null;
  const inputs: RunInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const row = item as { t?: unknown; key?: unknown; down?: unknown };
    const t = Math.floor(Number(row.t));
    const key = row.key;
    if (!Number.isFinite(t) || t < 0 || t > ROOM_MS + 12000) return null;
    if (key !== "left" && key !== "right" && key !== "jump" && key !== "down" && key !== "dash") return null;
    if (typeof row.down !== "boolean") return null;
    if (inputs.length > 0 && t < inputs[inputs.length - 1].t) return null;
    inputs.push({ t, key, down: row.down });
  }
  return inputs;
}

export function simulateRoom(seed: string, room: number, inputs: RunInput[], limitMs: number) {
  const state = createRun(seed, room);
  const cap = Math.max(0, Math.min(ROOM_MS, limitMs));
  let index = 0;
  while (state.alive && !state.won && (state.t * 1000 < cap || state.bossCheer > 0 || state.exitWalk > 0)) {
    const now = state.t * 1000;
    while (index < inputs.length && inputs[index].t <= now + 0.6) {
      applyInput(state, inputs[index]);
      index += 1;
    }
    stepRun(state);
  }
  while (state.won && (state.slide > 0 || state.celebrate > 0) && state.t * 1000 < cap + 8000) stepRun(state);
  return {
    score: state.score,
    survivedMs: Math.round(state.t * 1000),
    coins: state.coins,
    won: state.won,
    alive: state.alive,
  };
}

export function guacForRun(score: number, won: boolean) {
  if (!won && score < 8) return 0;
  return Math.min(36, (won ? 6 : 2) + Math.floor(score / 8));
}
