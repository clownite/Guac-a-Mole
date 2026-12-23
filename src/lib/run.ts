export const STEP_MS = 1000 / 60;
export const ROOM_MS = 70000;
export const DAILY_ROOM_ID = 11;
export const DAILY_PRIZE = 4;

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
  { id: 2, name: "Sentiero dei noccioli", story: "Sul sentiero restano bucce e impronte piccole. Qualcuno è passato di corsa.", rule: "Sul sentiero i semi camminano più svelti.", boss: null },
  { id: 3, name: "Serra viola", story: "Nella serra i semi dormono. Si svegliano solo quando Guacha arriva vicino.", rule: "I semi restano fermi finché Guacha non si avvicina.", boss: null },
  { id: 4, name: "Ponte dei Guac", story: "Sotto il ponte c'è il buio. Un salto corto non basta più.", rule: "Le assi del ponte tengono Guacha un attimo in più dopo il bordo.", boss: null },
  { id: 5, name: "Guardiano del nocciolo", story: "Il guardiano tiene la porta. Si ferma, salta e lancia un seme. Si batte saltandogli in testa, tre volte.", rule: "Dopo il secondo colpo il guardiano cambia ritmo, salta più in alto e lancia più svelto.", boss: "Guardiano" },
  { id: 6, name: "Notte dei semi", story: "Dopo il guardiano il sentiero è buio. I Guac gialli fanno da guida.", rule: "Al buio i Guac si vedono e si prendono solo da vicino.", boss: null },
  { id: 7, name: "Fiume lento", story: "Sul fiume ci sono pietre. Restare fermi le fa affondare.", rule: "Le pietre sul fiume affondano se Guacha ci resta sopra.", boss: null },
  { id: 8, name: "Collina del toast", story: "In cima il vento porta altri semi. Restare fermi non serve.", rule: "Sulla collina il vento spinge Guacha, avanti e indietro.", boss: null },
  { id: 9, name: "Porta del frutteto", story: "Dietro la porta c'è il re. Prima bisogna arrivarci interi.", rule: "Davanti alla porta i semi arrivano a coppie.", boss: null },
  { id: 10, name: "Re della buccia", story: "Il re ha chiuso il frutteto. Si ferma, salta e lancia un seme. Tre salti sulla testa, poi Guacha può tornare a casa.", rule: "Dopo il secondo colpo il re cambia ritmo, salta più in alto e lancia più svelto.", boss: "Re della buccia" },
];

export const DAILY_ROOM: RoomInfo = {
  id: DAILY_ROOM_ID,
  name: "Stanza del giorno",
  story: "Ogni giorno Guacha apre una stanza corta. Dentro ci sono un seme che dorme, una pietra sul fiume e un po' di vento.",
  rule: "È gratis, si può rifare finché non la finisci, e la prima vittoria del giorno dà 4 Guac.",
  boss: null,
};

export type Gap = { x: number; w: number };
export type Spike = { x: number; w: number };
export type Pickup = { x: number; y: number; taken: boolean };
export type Pit = { x: number; y: number; taken: boolean };
export type Shot = { x: number; y: number; vx: number; vy: number; alive: boolean };
export type Foe = { x: number; dir: number; min: number; max: number; alive: boolean; awake: boolean; w: number; h: number };
export type Stone = { x: number; w: number; stood: number; sink: number };
export type RunInput = { t: number; key: "left" | "right" | "jump" | "dash"; down: boolean };

export type RunState = {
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
  spikes: Spike[];
  pickups: Pickup[];
  foes: Foe[];
  stones: Stone[];
  pit: Pit | null;
  hearts: number;
  invuln: number;
  safeX: number;
  boost: number;
  dash: number;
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

export function roomInfo(room: number) {
  if (room === DAILY_ROOM_ID) return DAILY_ROOM;
  return ROOMS[Math.max(0, Math.min(ROOMS.length - 1, room - 1))] ?? ROOMS[0];
}

export function bossSize(room: number) {
  return room >= 10 ? { w: 100, h: 132 } : { w: 86, h: 116 };
}

export function lossCost(room: number) {
  if (room === DAILY_ROOM_ID) return 0;
  return room >= 10 ? 3 : 2;
}

export function entryCost(room: number) {
  if (room === DAILY_ROOM_ID) return 0;
  return room >= 10 ? 3 : 2;
}

export function pickupRadius(room: number) {
  if (room === 1) return 46;
  if (room === 6) return 22;
  return 30;
}

export function coyoteFor(room: number) {
  return room === 4 ? 0.22 : WORLD.coyote;
}

export function foeSpeed(room: number) {
  if (room === 2) return 68;
  if (room === 9) return 54;
  return 46;
}

export function windAt(room: number, t: number) {
  if (room === 8) return Math.sin(t * 0.65) * 54;
  if (room === DAILY_ROOM_ID) return Math.sin(t * 0.9) * 26;
  return 0;
}

export function bossSpeed(hits: number) {
  return hits >= 2 ? 98 : 54;
}

export function bossHurt(hits: number) {
  return hits >= 2 ? 0.26 : 0.45;
}

function foe(x: number, min: number, max: number, awake: boolean): Foe {
  return { x, dir: 1, min, max, alive: true, awake, w: 36, h: 30 };
}

function stonesFor(gaps: Gap[]) {
  return gaps.map((gap) => {
    const w = Math.min(58, Math.max(46, gap.w - 22));
    return { x: gap.x + (gap.w - w) / 2, w, stood: 0, sink: 0 };
  });
}

function buildDaily(seed: string) {
  const rand = rngFrom(`${seed}:${DAILY_ROOM_ID}`);
  const length = 1180;
  const gapW = 86 + rand() * 10;
  const gaps: Gap[] = [{ x: 520, w: gapW }];
  const spikes: Spike[] = [{ x: 150, w: 28 }, { x: 760, w: 28 }];
  const pickups: Pickup[] = [
    { x: 240, y: WORLD.ground - 36, taken: false },
    { x: 520 + gapW * 0.5, y: WORLD.ground - 108, taken: false },
    { x: 900, y: WORLD.ground - 36, taken: false },
  ];
  const foes: Foe[] = [foe(340, 320, 372, false)];
  return { length, gaps, spikes, pickups, foes, stones: stonesFor(gaps), pit: { x: 430, y: WORLD.ground - 78, taken: false }, boss: null };
}

export function buildRoom(seed: string, room: number) {
  const info = roomInfo(room);
  if (info.id === DAILY_ROOM_ID) return buildDaily(seed);
  const rand = rngFrom(`${seed}:${info.id}`);
  const boss = Boolean(info.boss);
  const length = boss ? 2400 : 2300 + info.id * 70;
  const gaps: Gap[] = [];
  const spikes: Spike[] = [];
  const pickups: Pickup[] = [];
  const foes: Foe[] = [];
  const asleep = info.id === 3;
  spikes.push({ x: 118, w: 28 });
  foes.push(foe(196, 188, 228, !asleep));
  let x = 470;
  const end = boss ? length - 1040 : length - 220;
  while (x < end) {
    const gapW = Math.min(118, 78 + info.id * 3 + rand() * 14);
    gaps.push({ x, w: gapW });
    pickups.push({ x: x + gapW * 0.5, y: WORLD.ground - 108, taken: false });
    const land = 450 + rand() * 20;
    const foeX = x + gapW + 250;
    if (foeX + 48 < x + gapW + land - 36) {
      foes.push(foe(foeX, foeX - 8, foeX + 36, !asleep));
      if (info.id === 9 && foeX + 92 < x + gapW + land - 36) {
        foes.push(foe(foeX + 52, foeX + 44, foeX + 88, true));
      }
    }
    spikes.push({ x: x + gapW + 168, w: 28 });
    if (rand() > 0.35) pickups.push({ x: x - 36, y: WORLD.ground - 36, taken: false });
    x += gapW + Math.max(150, land);
  }
  return {
    length,
    gaps,
    spikes,
    pickups,
    foes,
    stones: info.id === 7 ? stonesFor(gaps) : [],
    pit: { x: boss ? length - 620 : 360, y: WORLD.ground - 86, taken: false },
    boss: boss
      ? { x: length - 280, dir: -1, hits: 0, alive: true, hurt: 0, lift: 0, vy: 0, wait: 0.8, hopIn: 1.1, throwIn: 1.4, shots: [] }
      : null,
  };
}

export function createRun(seed: string, room: number): RunState {
  const course = buildRoom(seed, room);
  return {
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
    spikes: course.spikes,
    pickups: course.pickups,
    foes: course.foes,
    stones: course.stones,
    pit: course.pit,
    hearts: 1,
    invuln: 0,
    safeX: 36,
    boost: 0,
    dash: 0,
    boss: course.boss,
  };
}

function recover(state: RunState) {
  state.x = state.safeX;
  state.y = WORLD.ground;
  state.vx = 0;
  state.vy = 0;
  state.grounded = true;
  state.coyote = 0;
}

function hurt(state: RunState) {
  const fell = state.y > WORLD.ground + 48;
  if (state.invuln > 0) {
    if (fell) recover(state);
    return;
  }
  if (state.hearts > 0) {
    state.hearts -= 1;
    state.invuln = 1.5;
    recover(state);
    return;
  }
  state.alive = false;
}

function stoneUnder(state: RunState, worldX: number) {
  return state.stones.find((stone) => stone.sink < 26 && worldX > stone.x + 2 && worldX < stone.x + stone.w - 2) ?? null;
}

function solidUnder(state: RunState, worldX: number) {
  if (worldX < 8 || worldX > state.length - 8) return true;
  if (stoneUnder(state, worldX)) return true;
  return !state.gaps.some((gap) => worldX > gap.x + 2 && worldX < gap.x + gap.w - 2);
}

function overlaps(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function applyInput(state: RunState, input: RunInput) {
  if (input.key === "left") state.left = input.down;
  if (input.key === "right") state.right = input.down;
  if (input.key === "jump" && input.down && (state.grounded || state.coyote > 0) && state.alive && !state.won) {
    state.vy = state.boost > 0 ? WORLD.jump * 1.28 : WORLD.jump;
    state.grounded = false;
    state.coyote = 0;
  }
  if (input.key === "dash" && input.down && state.alive && !state.won) state.dash = 0.24;
}

export function stepRun(state: RunState) {
  if (!state.alive) return;
  const dt = STEP_MS / 1000;
  state.t += dt;
  if (state.celebrate > 0) {
    state.celebrate = Math.max(0, state.celebrate - dt);
    state.y = WORLD.ground - Math.abs(Math.sin(state.celebrate * 10)) * 18;
    return;
  }
  if (state.won) return;

  if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
  if (state.boost > 0) state.boost = Math.max(0, state.boost - dt);
  if (state.dash > 0) state.dash = Math.max(0, state.dash - dt);
  const move = (state.right ? 1 : 0) - (state.left ? 1 : 0);
  const pace = state.dash > 0 ? WORLD.speed * 1.85 : WORLD.speed;
  state.vx = (move !== 0 ? move : state.dash > 0 ? state.face : 0) * pace;
  if (move !== 0) state.face = move;
  state.x = Math.max(16, Math.min(state.length - 16, state.x + state.vx * dt));
  const wind = windAt(state.room, state.t);
  if (wind !== 0) state.x = Math.max(16, Math.min(state.length - 16, state.x + wind * dt));

  const foot = state.x;
  const stone = stoneUnder(state, foot);
  const supported = solidUnder(state, foot);
  if (state.grounded && !supported) {
    state.grounded = false;
    state.coyote = coyoteFor(state.room);
    state.vy = 30;
  }
  if (!state.grounded) {
    state.vy += WORLD.gravity * dt;
    state.y += state.vy * dt;
    if (state.coyote > 0) state.coyote = Math.max(0, state.coyote - dt);
    if (state.vy >= 0 && state.y >= WORLD.ground && solidUnder(state, state.x)) {
      state.y = WORLD.ground;
      state.vy = 0;
      state.grounded = true;
    }
  } else {
    state.y = WORLD.ground;
  }

  if (state.grounded && stone && stoneUnder(state, state.x) === stone) {
    stone.stood += dt;
    if (stone.stood > 0.42) stone.sink += 52 * dt;
  }

  if (state.y > WORLD.ground + 48) {
    hurt(state);
    return;
  }

  const bodyX = state.x - WORLD.playerW * 0.35;
  const bodyY = state.y - WORLD.playerH;

  for (const spike of state.spikes) {
    if (overlaps(bodyX, bodyY, WORLD.playerW * 0.7, WORLD.playerH, spike.x, WORLD.ground - 16, spike.w, 16) && state.y > WORLD.ground - 18) {
      hurt(state);
      return;
    }
  }

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    if (!foe.awake) {
      if (Math.abs(foe.x - state.x) < 150) foe.awake = true;
      else continue;
    }
    foe.x += foe.dir * foeSpeed(state.room) * dt;
    if (foe.x < foe.min || foe.x > foe.max) foe.dir *= -1;
    const hit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, WORLD.playerH, foe.x, WORLD.ground - foe.h, foe.w, foe.h);
    if (!hit) continue;
    if (state.y <= WORLD.ground - foe.h + 26) {
      foe.alive = false;
      state.vy = WORLD.jump * 0.42;
      state.grounded = false;
      state.y = Math.min(state.y, WORLD.ground - foe.h);
      state.score += 15;
    } else {
      hurt(state);
      return;
    }
  }

  if (state.boss?.alive) {
    const boss = state.boss;
    if (boss.hurt > 0) boss.hurt = Math.max(0, boss.hurt - dt);
    boss.wait -= dt;
    if (boss.wait <= 0) boss.wait = boss.hits >= 2 ? 0.7 : 1.15;
    const paused = boss.wait < 0.28;
    if (!paused) boss.x += boss.dir * bossSpeed(boss.hits) * dt;
    const left = state.length - 460;
    const right = state.length - 120;
    if (boss.x < left || boss.x > right) boss.dir *= -1;
    boss.hopIn -= dt;
    if (boss.lift <= 0 && boss.hopIn <= 0) {
      boss.vy = boss.hits >= 2 ? -420 : -300;
      boss.hopIn = boss.hits >= 2 ? 0.85 : 1.35;
    }
    if (boss.lift > 0 || boss.vy < 0) {
      boss.vy += WORLD.gravity * dt;
      boss.lift = Math.max(0, boss.lift - boss.vy * dt);
      if (boss.lift <= 0) {
        boss.lift = 0;
        boss.vy = 0;
      }
    }
    boss.throwIn -= dt;
    if (boss.throwIn <= 0) {
      const dir = state.x < boss.x ? -1 : 1;
      boss.shots.push({
        x: boss.x + bossSize(state.room).w * 0.5,
        y: WORLD.ground - bossSize(state.room).h * 0.55 - boss.lift,
        vx: dir * (boss.hits >= 2 ? 170 : 120),
        vy: -240,
        alive: true,
      });
      boss.throwIn = boss.hits >= 2 ? 1.05 : 1.7;
    }
    const size = bossSize(state.room);
    const bw = size.w;
    const bh = size.h;
    const bossTop = WORLD.ground - bh - boss.lift;
    const hit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, WORLD.playerH, boss.x, bossTop, bw, bh);
    if (hit && boss.hurt <= 0) {
      if (state.y <= bossTop + 28) {
        boss.hits += 1;
        boss.hurt = bossHurt(boss.hits);
        state.vy = WORLD.jump * 0.62;
        state.grounded = false;
        state.score += 25;
        if (boss.hits >= 3) {
          boss.alive = false;
          state.won = true;
          state.celebrate = 1.6;
          state.score += 40;
        }
      } else {
        hurt(state);
        return;
      }
    }
    for (const shot of boss.shots) {
      if (!shot.alive) continue;
      shot.vy += WORLD.gravity * dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.y > WORLD.ground + 20 || shot.x < state.length - 520 || shot.x > state.length - 40) shot.alive = false;
      const shotHit = overlaps(bodyX, bodyY, WORLD.playerW * 0.7, WORLD.playerH, shot.x - 8, shot.y - 8, 16, 16);
      if (!shotHit) continue;
      if (state.vy > 0 && state.y < shot.y + 10) {
        shot.alive = false;
        state.vy = WORLD.jump * 0.4;
        state.grounded = false;
        state.score += 12;
      } else {
        shot.alive = false;
        hurt(state);
        return;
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

  if (state.pit && !state.pit.taken) {
    const dx = state.pit.x - state.x;
    const dy = state.pit.y - (state.y - WORLD.playerH * 0.45);
    if (dx * dx + dy * dy < 34 * 34) {
      state.pit.taken = true;
      state.boost = 4.2;
      state.score += 20;
    }
  }

  if (state.grounded && solidUnder(state, state.x)) state.safeX = state.x;

  if (!state.boss && state.x >= state.length - 70) {
    state.won = true;
    state.celebrate = 1.4;
    state.score += 20;
  }

  state.camera = Math.max(0, Math.min(state.length - WORLD.width, state.x - 110));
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
    if (!Number.isFinite(t) || t < 0 || t > ROOM_MS + 800) return null;
    if (key !== "left" && key !== "right" && key !== "jump" && key !== "dash") return null;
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
  while (state.alive && !state.won && state.t * 1000 < cap) {
    const now = state.t * 1000;
    while (index < inputs.length && inputs[index].t <= now + 0.6) {
      applyInput(state, inputs[index]);
      index += 1;
    }
    stepRun(state);
  }
  while (state.won && state.celebrate > 0 && state.t * 1000 < cap + 2000) stepRun(state);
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
