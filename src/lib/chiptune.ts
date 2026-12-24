type Song = {
  bpm: number;
  lead: number[];
  harmony: number[];
  bass: number[];
  horror?: boolean;
};

const DOOR_SONG = 200;
const DOOR_OPEN_SONG = 201;
const HORROR: Song = {
  bpm: 52,
  horror: true,
  lead: [69, 68, 69, 0, 72, 71, 70, 0, 69, 0, 65, 64, 63, 0, 62, 0, 61, 62, 63, 0, 64, 63, 62, 0, 58, 0, 57, 0, 56, 0, 0, 0],
  harmony: [63, 0, 0, 0, 62, 0, 0, 0, 61, 0, 0, 0, 58, 0, 0, 0, 57, 0, 0, 0, 56, 0, 0, 0, 55, 0, 0, 0, 51, 0, 0, 0],
  bass: [33, 0, 33, 0, 32, 0, 0, 0, 31, 0, 31, 0, 28, 0, 0, 0, 29, 0, 29, 0, 27, 0, 0, 0, 26, 0, 25, 0, 24, 0, 0, 0],
};

const SONGS: Record<number, Song> = {
  1: {
    bpm: 68,
    lead: [72, 72, 76, 0, 74, 72, 71, 0, 69, 0, 72, 74, 72, 0, 0, 0, 67, 67, 71, 72, 74, 0, 72, 71, 69, 0, 67, 0, 64, 0, 0, 0],
    harmony: [64, 0, 0, 0, 65, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0],
    bass: [48, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 48, 0, 0, 0],
  },
  2: {
    bpm: 72,
    lead: [67, 0, 69, 71, 72, 0, 71, 0, 69, 0, 67, 0, 64, 0, 0, 0, 65, 0, 67, 69, 71, 0, 69, 0, 67, 0, 64, 0, 62, 0, 0, 0],
    harmony: [60, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0],
    bass: [43, 0, 0, 0, 0, 0, 0, 0, 40, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 38, 0, 0, 0, 43, 0, 0, 0],
  },
  3: {
    bpm: 64,
    lead: [76, 74, 72, 74, 72, 71, 69, 71, 71, 72, 72, 71, 69, 67, 69, 67, 67, 69, 71, 69, 71, 72, 72, 71, 71, 69, 67, 69, 67, 64, 67, 64],
    harmony: [64, 0, 62, 0, 60, 0, 62, 0, 62, 0, 60, 0, 59, 0, 60, 0, 59, 0, 60, 0, 62, 0, 60, 0, 62, 0, 59, 0, 60, 0, 59, 0],
    bass: [45, 0, 0, 0, 45, 0, 0, 0, 41, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0, 40, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0],
  },
  4: {
    bpm: 66,
    lead: [69, 0, 72, 0, 74, 0, 72, 0, 71, 0, 69, 0, 67, 0, 0, 0, 64, 0, 67, 0, 69, 0, 72, 0, 71, 0, 69, 0, 67, 0, 0, 0],
    harmony: [60, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 60, 0, 0, 0, 62, 0, 0, 0, 59, 0, 0, 0],
    bass: [45, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 40, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0],
  },
  5: {
    bpm: 70,
    lead: [64, 0, 67, 0, 69, 0, 71, 0, 72, 0, 71, 0, 69, 0, 0, 0, 67, 0, 64, 0, 62, 0, 64, 0, 67, 0, 0, 0, 64, 0, 0, 0],
    harmony: [55, 0, 0, 0, 59, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 57, 0, 0, 0, 55, 0, 0, 0, 59, 0, 0, 0, 55, 0, 0, 0],
    bass: [40, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 36, 0, 0, 0, 40, 0, 0, 0],
  },
  6: {
    bpm: 60,
    lead: [69, 71, 72, 71, 72, 71, 69, 67, 71, 69, 67, 69, 67, 65, 67, 65, 65, 67, 69, 67, 69, 67, 65, 64, 67, 65, 64, 65, 64, 62, 64, 62],
    harmony: [57, 0, 60, 0, 60, 0, 57, 0, 60, 0, 57, 0, 55, 0, 57, 0, 53, 0, 57, 0, 57, 0, 53, 0, 55, 0, 53, 0, 52, 0, 55, 0],
    bass: [45, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0, 40, 0, 0, 0],
  },
  7: {
    bpm: 64,
    lead: [67, 0, 69, 0, 71, 0, 72, 0, 71, 0, 69, 0, 67, 0, 0, 0, 64, 0, 67, 0, 69, 0, 67, 0, 64, 0, 62, 0, 64, 0, 0, 0],
    harmony: [59, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 55, 0, 0, 0, 59, 0, 0, 0, 57, 0, 0, 0, 55, 0, 0, 0],
    bass: [43, 0, 0, 0, 0, 0, 0, 0, 40, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 38, 0, 0, 0, 43, 0, 0, 0],
  },
  8: {
    bpm: 70,
    lead: [72, 0, 74, 0, 76, 0, 74, 0, 72, 0, 71, 0, 69, 0, 0, 0, 67, 0, 69, 0, 71, 0, 72, 0, 74, 0, 72, 0, 71, 0, 0, 0],
    harmony: [64, 0, 0, 0, 67, 0, 0, 0, 65, 0, 0, 0, 64, 0, 0, 0, 60, 0, 0, 0, 64, 0, 0, 0, 65, 0, 0, 0, 62, 0, 0, 0],
    bass: [48, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0],
  },
  9: {
    bpm: 68,
    lead: [71, 0, 72, 0, 74, 0, 72, 0, 71, 0, 69, 0, 67, 0, 0, 0, 64, 0, 67, 0, 69, 0, 71, 0, 72, 0, 71, 0, 69, 0, 0, 0],
    harmony: [62, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 60, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0],
    bass: [40, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 38, 0, 0, 0, 40, 0, 0, 0],
  },
  10: {
    bpm: 62,
    lead: [67, 68, 70, 68, 70, 72, 70, 68, 70, 68, 67, 65, 65, 67, 65, 63, 63, 65, 67, 65, 67, 70, 68, 67, 68, 67, 65, 63, 63, 62, 63, 60],
    harmony: [58, 0, 62, 0, 62, 0, 58, 0, 62, 0, 58, 0, 55, 0, 58, 0, 55, 0, 58, 0, 58, 0, 55, 0, 58, 0, 55, 0, 53, 0, 55, 0],
    bass: [43, 0, 0, 0, 43, 0, 0, 0, 46, 0, 0, 0, 46, 0, 0, 0, 41, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0, 43, 0, 0, 0],
  },
  101: {
    bpm: 66,
    lead: [72, 0, 74, 0, 76, 0, 74, 0, 72, 0, 71, 0, 69, 0, 0, 0, 67, 0, 69, 0, 71, 0, 72, 0, 71, 0, 69, 0, 67, 0, 0, 0],
    harmony: [64, 0, 0, 0, 65, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 62, 0, 0, 0, 64, 0, 0, 0, 59, 0, 0, 0],
    bass: [48, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 48, 0, 0, 0],
  },
};

function shiftSong(song: Song, steps: number, bpm: number): Song {
  const lift = (note: number) => (note ? note + steps : 0);
  return { bpm, lead: song.lead.map(lift), harmony: song.harmony.map(lift), bass: song.bass.map(lift) };
}

const DOOR_OPEN: Song = {
  bpm: 96,
  lead: [72, 76, 79, 84, 79, 76, 72, 0, 74, 77, 81, 86, 81, 77, 74, 0, 76, 79, 84, 88, 84, 79, 76, 0, 72, 0, 76, 0, 79, 0, 84, 0],
  harmony: [64, 0, 67, 0, 71, 0, 67, 0, 65, 0, 69, 0, 72, 0, 69, 0, 67, 0, 71, 0, 74, 0, 71, 0, 64, 0, 67, 0, 71, 0, 76, 0],
  bass: [48, 0, 48, 0, 43, 0, 43, 0, 45, 0, 45, 0, 41, 0, 41, 0, 43, 0, 43, 0, 40, 0, 40, 0, 48, 0, 43, 0, 48, 0, 36, 0],
};

function songFor(room: number): Song {
  if (room === DOOR_SONG) return HORROR;
  if (room === DOOR_OPEN_SONG) return DOOR_OPEN;
  if (SONGS[room]) return SONGS[room];
  const world = Math.max(1, Math.ceil(room / 10));
  const level = ((room - 1) % 10) + 1;
  const base = SONGS[((world - 1) % 10) + 1] ?? SONGS[1];
  return shiftSong(base, (world % 5) - 2, Math.max(58, base.bpm - 2 + (level % 3)));
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let songTimer = 0;
let songStep = 0;
let songRoom = 0;
let songNext = 0;
let songPaused = false;

function midiHz(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

function audio() {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.28;
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.55;
      sfxGain.connect(master);
    }
    if (ctx.state !== "running") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  dest: GainNode,
  when: number,
  slide = 0,
) {
  const context = audio();
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), when + dur);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(vol, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function playStep(song: Song, step: number, when: number) {
  if (!musicGain) return;
  const lead = song.lead[step % song.lead.length];
  const harmony = song.harmony[step % song.harmony.length];
  const bass = song.bass[step % song.bass.length];
  const beat = 60 / song.bpm / 2;
  if (song.horror) {
    if (lead) tone(midiHz(lead), beat * 1.35, "square", 0.07, musicGain, when);
    if (harmony) tone(midiHz(harmony), beat * 1.8, "square", 0.036, musicGain, when);
    if (bass) tone(midiHz(bass), beat * 2.2, "sawtooth", 0.055, musicGain, when);
    if (step % 4 === 0) tone(midiHz(bass || 28), beat * 0.4, "square", 0.04, musicGain, when, -18);
    return;
  }
  if (lead) tone(midiHz(lead), beat * 1.7, "triangle", 0.09, musicGain, when);
  if (harmony) tone(midiHz(harmony), beat * 2.1, "sine", 0.04, musicGain, when);
  if (bass) tone(midiHz(bass), beat * 2.4, "triangle", 0.07, musicGain, when);
}

function tickSong() {
  const context = audio();
  const song = songFor(songRoom);
  if (!context || !song || songPaused) return;
  const beat = 60 / song.bpm / 2;
  while (songNext < context.currentTime + 0.18) {
    playStep(song, songStep, songNext);
    songStep += 1;
    songNext += beat;
  }
}

export function unlockAudio() {
  audio();
}

export function sfx(kind: "jump" | "coin" | "hit" | "stomp" | "fly" | "bell" | "win" | "ui" | "pause" | "break" | "boss" | "cheer" | "wing" | "heart" | "die" | "tv") {
  const context = audio();
  if (!context || !sfxGain) return;
  const now = context.currentTime;
  if (kind === "jump") {
    tone(420, 0.09, "square", 0.16, sfxGain, now, 220);
    return;
  }
  if (kind === "coin") {
    tone(988, 0.055, "square", 0.16, sfxGain, now);
    tone(1319, 0.16, "square", 0.14, sfxGain, now + 0.055);
    tone(1976, 0.08, "square", 0.05, sfxGain, now + 0.055);
    return;
  }
  if (kind === "wing") {
    tone(620, 0.035, "square", 0.11, sfxGain, now, -80);
    tone(480, 0.04, "square", 0.1, sfxGain, now + 0.04, -60);
    tone(700, 0.045, "triangle", 0.08, sfxGain, now + 0.085, 40);
    return;
  }
  if (kind === "heart") {
    tone(523, 0.08, "triangle", 0.13, sfxGain, now);
    tone(659, 0.09, "square", 0.1, sfxGain, now + 0.07);
    tone(784, 0.14, "triangle", 0.12, sfxGain, now + 0.15);
    tone(1046, 0.18, "square", 0.07, sfxGain, now + 0.24);
    return;
  }
  if (kind === "die") {
    tone(392, 0.2, "square", 0.13, sfxGain, now);
    tone(349, 0.2, "square", 0.12, sfxGain, now + 0.18);
    tone(311, 0.22, "square", 0.12, sfxGain, now + 0.36);
    tone(262, 0.26, "triangle", 0.12, sfxGain, now + 0.56);
    tone(196, 0.42, "triangle", 0.1, sfxGain, now + 0.8);
    tone(147, 0.5, "square", 0.06, sfxGain, now + 1.05);
    return;
  }
  if (kind === "hit") {
    tone(180, 0.16, "square", 0.18, sfxGain, now, -80);
    return;
  }
  if (kind === "stomp") {
    tone(320, 0.07, "square", 0.18, sfxGain, now, -140);
    tone(640, 0.09, "triangle", 0.14, sfxGain, now + 0.05);
    tone(880, 0.08, "square", 0.08, sfxGain, now + 0.1);
    return;
  }
  if (kind === "break") {
    tone(180, 0.06, "square", 0.12, sfxGain, now, -40);
    tone(320, 0.08, "triangle", 0.1, sfxGain, now + 0.03);
    tone(140, 0.1, "square", 0.08, sfxGain, now + 0.07, -50);
    return;
  }
  if (kind === "fly") {
    tone(660, 0.08, "square", 0.12, sfxGain, now);
    tone(880, 0.1, "square", 0.12, sfxGain, now + 0.07);
    tone(1174, 0.12, "triangle", 0.1, sfxGain, now + 0.14);
    return;
  }
  if (kind === "bell") {
    tone(988, 0.18, "triangle", 0.2, sfxGain, now);
    tone(1318, 0.28, "square", 0.12, sfxGain, now + 0.04);
    tone(1568, 0.36, "triangle", 0.1, sfxGain, now + 0.1);
    return;
  }
  if (kind === "win") {
    tone(523, 0.12, "square", 0.14, sfxGain, now);
    tone(659, 0.12, "square", 0.14, sfxGain, now + 0.12);
    tone(784, 0.12, "square", 0.14, sfxGain, now + 0.24);
    tone(1046, 0.28, "triangle", 0.16, sfxGain, now + 0.36);
    return;
  }
  if (kind === "boss") {
    tone(196, 0.16, "square", 0.16, sfxGain, now, -40);
    tone(185, 0.16, "square", 0.16, sfxGain, now + 0.18, -30);
    tone(147, 0.28, "square", 0.18, sfxGain, now + 0.38, -50);
    tone(110, 0.42, "triangle", 0.12, sfxGain, now + 0.7);
    return;
  }
  if (kind === "cheer") {
    tone(523, 0.1, "square", 0.14, sfxGain, now);
    tone(659, 0.1, "square", 0.14, sfxGain, now + 0.12);
    tone(784, 0.1, "square", 0.14, sfxGain, now + 0.24);
    tone(1046, 0.16, "square", 0.14, sfxGain, now + 0.36);
    tone(784, 0.1, "triangle", 0.12, sfxGain, now + 0.56);
    tone(1046, 0.1, "square", 0.14, sfxGain, now + 0.7);
    tone(1318, 0.28, "triangle", 0.16, sfxGain, now + 0.84);
    return;
  }
  if (kind === "pause") {
    tone(392, 0.08, "square", 0.1, sfxGain, now);
    return;
  }
  if (kind === "tv") {
    tone(880, 0.08, "square", 0.12, sfxGain, now, -420);
    tone(220, 0.16, "triangle", 0.1, sfxGain, now + 0.08, -140);
    tone(90, 0.22, "square", 0.08, sfxGain, now + 0.2, -40);
    return;
  }
  tone(kind === "ui" ? 520 : 440, 0.05, "square", 0.1, sfxGain, now);
}

export function startDoorSong() {
  startLevelSong(DOOR_SONG);
}

export function startDoorOpenSong() {
  startLevelSong(DOOR_OPEN_SONG);
}

export function startLevelSong(room: number) {
  const context = audio();
  if (!context) return;
  stopLevelSong();
  songRoom = room;
  songStep = 0;
  songPaused = false;
  songNext = context.currentTime + 0.05;
  songTimer = window.setInterval(tickSong, 40);
  tickSong();
}

export function pauseLevelSong(paused: boolean) {
  const context = audio();
  if (!context) return;
  if (songPaused === paused) return;
  songPaused = paused;
  if (paused) return;
  songNext = context.currentTime + 0.04;
  tickSong();
}

export function stopLevelSong() {
  if (songTimer) window.clearInterval(songTimer);
  songTimer = 0;
  songRoom = 0;
  songPaused = false;
}
