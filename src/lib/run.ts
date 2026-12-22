export const RUN_MS = 40000;
export const STEP_MS = 1000 / 60;

export const WORLD = {
  width: 360,
  height: 440,
  ground: 358,
  playerX: 70,
  playerW: 80,
  playerH: 108,
  gravity: 1580,
  jump: -730,
  coyote: 0.11,
};

export type Gap = { x: number; w: number };
export type Pickup = { x: number; y: number; taken: boolean };

export type RunState = {
  t: number;
  camera: number;
  y: number;
  vy: number;
  grounded: boolean;
  coyote: number;
  score: number;
  coins: number;
  alive: boolean;
  gaps: Gap[];
  pickups: Pickup[];
  hop: number;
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

export function speedAt(t: number) {
  const u = Math.min(1, Math.max(0, t / 40));
  return 156 + u * 42 + u * u * 78;
}

export function buildCourse(seed: string) {
  const rand = rngFrom(seed);
  const gaps: Gap[] = [];
  const pickups: Pickup[] = [];
  let x = 420;
  const span = speedAt(40) * 40;
  const limit = span + 900;
  while (x < limit) {
    const pace = Math.min(1, x / span);
    const gapW = 42 + pace * 28 + rand() * 10;
    gaps.push({ x, w: gapW });
    pickups.push({ x: x + gapW * 0.5, y: WORLD.ground - 86 - rand() * 18, taken: false });
    if (rand() > 0.42) {
      pickups.push({ x: x - 38 - rand() * 16, y: WORLD.ground - 34, taken: false });
    }
    const land = 198 - pace * 82 + rand() * 34;
    x += gapW + land;
  }
  return { gaps, pickups };
}

export function createRun(seed: string): RunState {
  const course = buildCourse(seed);
  return {
    t: 0,
    camera: 0,
    y: WORLD.ground,
    vy: 0,
    grounded: true,
    coyote: 0,
    score: 0,
    coins: 0,
    alive: true,
    gaps: course.gaps,
    pickups: course.pickups,
    hop: 0,
  };
}

function solidUnder(state: RunState, worldX: number) {
  return !state.gaps.some((gap) => worldX > gap.x + 2 && worldX < gap.x + gap.w - 2);
}

export function stepRun(state: RunState, jump: boolean) {
  if (!state.alive || state.t * 1000 >= RUN_MS) return;
  const dt = STEP_MS / 1000;
  const speed = speedAt(state.t);
  state.camera += speed * dt;
  state.t += dt;
  if (state.hop > 0) state.hop = Math.max(0, state.hop - dt);

  const center = state.camera + WORLD.playerX + WORLD.playerW * 0.5;
  const supported = solidUnder(state, center);

  if (jump && (state.grounded || state.coyote > 0)) {
    state.vy = WORLD.jump;
    state.grounded = false;
    state.coyote = 0;
    state.hop = 0.18;
  }

  if (state.grounded && !supported) {
    state.grounded = false;
    state.coyote = WORLD.coyote;
    state.vy = 40;
  }

  if (!state.grounded) {
    state.vy += WORLD.gravity * dt;
    state.y += state.vy * dt;
    if (state.coyote > 0) state.coyote = Math.max(0, state.coyote - dt);
    if (state.vy >= 0 && state.y >= WORLD.ground && supported) {
      state.y = WORLD.ground;
      state.vy = 0;
      state.grounded = true;
      state.coyote = 0;
    }
  } else {
    state.y = WORLD.ground;
  }

  if (state.y > WORLD.ground + 42) {
    state.alive = false;
    return;
  }

  const bodyX = state.camera + WORLD.playerX + WORLD.playerW * 0.5;
  const bodyY = state.y - WORLD.playerH * 0.45;
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const dx = pickup.x - bodyX;
    const dy = pickup.y - bodyY;
    if (dx * dx + dy * dy < 28 * 28) {
      pickup.taken = true;
      state.coins += 1;
      state.score += 10;
    }
  }

  const survived = Math.min(RUN_MS, Math.round(state.t * 1000));
  state.score = state.coins * 10 + Math.floor(survived / 1000);
}

export function cleanTaps(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length > 180) return null;
  const taps: number[] = [];
  for (const item of raw) {
    const n = Math.floor(Number(item));
    if (!Number.isFinite(n) || n < 0 || n > RUN_MS + 400) return null;
    if (taps.length > 0 && n < taps[taps.length - 1] + 55) continue;
    taps.push(n);
  }
  return taps;
}

export function simulateRun(seed: string, taps: number[], limitMs: number) {
  const state = createRun(seed);
  const cap = Math.max(0, Math.min(RUN_MS, limitMs));
  let tapIndex = 0;
  while (state.alive && state.t * 1000 < cap) {
    const now = state.t * 1000;
    let jump = false;
    while (tapIndex < taps.length && taps[tapIndex] <= now + 0.6) {
      jump = true;
      tapIndex += 1;
    }
    stepRun(state, jump);
  }
  const survivedMs = Math.min(cap, Math.round(state.t * 1000));
  return {
    score: state.coins * 10 + Math.floor(survivedMs / 1000),
    survivedMs,
    coins: state.coins,
    alive: state.alive && survivedMs >= RUN_MS - 20,
  };
}

export function guacForRun(score: number, survivedMs: number) {
  if (survivedMs < 3500) return 0;
  if (score < 8) return 2;
  return Math.min(36, 4 + Math.floor(score / 5));
}
