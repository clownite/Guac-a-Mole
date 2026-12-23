type Song = {
  bpm: number;
  lead: number[];
  harmony: number[];
  bass: number[];
};

const SONGS: Record<number, Song> = {
  1: {
    bpm: 92,
    lead: [72, 0, 76, 79, 76, 0, 74, 72, 71, 0, 72, 76, 74, 72, 0, 0, 69, 0, 72, 76, 79, 76, 74, 72, 71, 74, 72, 69, 67, 0, 0, 0],
    harmony: [64, 0, 0, 67, 0, 0, 65, 0, 64, 0, 0, 67, 0, 65, 0, 0, 60, 0, 0, 64, 0, 0, 65, 0, 64, 0, 62, 0, 60, 0, 0, 0],
    bass: [48, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 48, 0, 0, 0],
  },
  2: {
    bpm: 100,
    lead: [67, 69, 71, 0, 72, 71, 69, 67, 64, 0, 67, 69, 71, 0, 69, 0, 72, 0, 74, 72, 71, 69, 67, 64, 62, 64, 67, 69, 67, 0, 0, 0],
    harmony: [60, 0, 62, 0, 64, 0, 62, 0, 59, 0, 60, 0, 62, 0, 60, 0, 64, 0, 65, 0, 64, 0, 62, 0, 59, 0, 60, 0, 59, 0, 0, 0],
    bass: [43, 0, 43, 0, 40, 0, 40, 0, 41, 0, 41, 0, 43, 0, 38, 0, 36, 0, 36, 0, 43, 0, 43, 0, 41, 0, 38, 0, 43, 0, 0, 0],
  },
  3: {
    bpm: 78,
    lead: [76, 0, 0, 74, 72, 0, 71, 0, 69, 0, 72, 0, 71, 0, 0, 0, 67, 0, 69, 71, 72, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0],
    harmony: [64, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 62, 0, 0, 0, 59, 0, 0, 0, 60, 0, 0, 0, 64, 0, 0, 0, 59, 0, 0, 0],
    bass: [45, 0, 0, 0, 0, 0, 41, 0, 40, 0, 0, 0, 0, 0, 43, 0, 41, 0, 0, 0, 0, 0, 45, 0, 40, 0, 0, 0, 43, 0, 0, 0],
  },
  4: {
    bpm: 88,
    lead: [69, 0, 72, 0, 76, 74, 72, 0, 71, 72, 74, 0, 72, 0, 69, 0, 67, 0, 69, 72, 74, 0, 76, 0, 74, 72, 71, 69, 67, 0, 0, 0],
    harmony: [60, 0, 0, 64, 0, 0, 65, 0, 64, 0, 0, 62, 0, 0, 60, 0, 59, 0, 0, 62, 0, 0, 64, 0, 62, 0, 60, 0, 59, 0, 0, 0],
    bass: [45, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0, 41, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0],
  },
  5: {
    bpm: 96,
    lead: [64, 0, 67, 0, 71, 0, 72, 71, 69, 0, 67, 0, 64, 0, 62, 0, 64, 67, 69, 0, 71, 0, 69, 67, 64, 0, 62, 64, 60, 0, 0, 0],
    harmony: [55, 0, 59, 0, 60, 0, 59, 0, 57, 0, 55, 0, 52, 0, 55, 0, 55, 0, 57, 0, 59, 0, 57, 0, 55, 0, 54, 0, 52, 0, 0, 0],
    bass: [40, 0, 0, 40, 43, 0, 0, 0, 41, 0, 0, 41, 36, 0, 0, 0, 40, 0, 0, 40, 43, 0, 0, 0, 38, 0, 36, 0, 40, 0, 0, 0],
  },
  6: {
    bpm: 72,
    lead: [69, 0, 0, 72, 0, 0, 71, 0, 67, 0, 0, 69, 0, 0, 64, 0, 65, 0, 0, 69, 0, 72, 0, 0, 71, 0, 69, 0, 67, 0, 0, 0],
    harmony: [57, 0, 0, 0, 60, 0, 0, 0, 55, 0, 0, 0, 57, 0, 0, 0, 53, 0, 0, 0, 57, 0, 0, 0, 55, 0, 0, 0, 52, 0, 0, 0],
    bass: [45, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 40, 0, 41, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0],
  },
  7: {
    bpm: 80,
    lead: [67, 0, 69, 71, 72, 0, 71, 69, 67, 0, 64, 0, 62, 64, 67, 0, 69, 0, 67, 64, 62, 0, 64, 0, 67, 69, 67, 64, 62, 0, 0, 0],
    harmony: [59, 0, 0, 62, 0, 0, 60, 0, 59, 0, 0, 55, 0, 0, 59, 0, 60, 0, 0, 55, 0, 0, 57, 0, 59, 0, 55, 0, 54, 0, 0, 0],
    bass: [43, 0, 0, 0, 40, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0, 36, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0],
  },
  8: {
    bpm: 90,
    lead: [74, 0, 76, 0, 79, 76, 74, 72, 71, 0, 72, 74, 76, 0, 74, 0, 72, 74, 76, 79, 76, 0, 74, 72, 71, 0, 69, 71, 72, 0, 0, 0],
    harmony: [67, 0, 0, 69, 0, 0, 67, 0, 64, 0, 0, 67, 0, 0, 65, 0, 64, 0, 67, 0, 69, 0, 67, 0, 64, 0, 62, 0, 64, 0, 0, 0],
    bass: [43, 0, 0, 0, 47, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0],
  },
  9: {
    bpm: 98,
    lead: [71, 72, 74, 0, 76, 0, 74, 72, 71, 0, 69, 71, 72, 0, 69, 0, 67, 69, 71, 72, 74, 0, 72, 71, 69, 0, 67, 69, 71, 0, 0, 0],
    harmony: [64, 0, 65, 0, 67, 0, 65, 0, 64, 0, 62, 0, 64, 0, 60, 0, 59, 0, 62, 0, 64, 0, 62, 0, 60, 0, 59, 0, 62, 0, 0, 0],
    bass: [40, 0, 40, 0, 43, 0, 43, 0, 41, 0, 41, 0, 36, 0, 36, 0, 38, 0, 38, 0, 43, 0, 43, 0, 41, 0, 38, 0, 40, 0, 0, 0],
  },
  10: {
    bpm: 84,
    lead: [67, 0, 70, 0, 74, 0, 72, 70, 67, 0, 65, 67, 70, 0, 67, 0, 65, 0, 67, 70, 74, 72, 70, 67, 65, 67, 65, 62, 60, 0, 0, 0],
    harmony: [58, 0, 0, 62, 0, 0, 60, 0, 58, 0, 0, 55, 0, 0, 58, 0, 53, 0, 0, 58, 0, 0, 60, 0, 58, 0, 55, 0, 53, 0, 0, 0],
    bass: [43, 0, 0, 0, 46, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0, 36, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 36, 0, 0, 0],
  },
  11: {
    bpm: 86,
    lead: [72, 74, 76, 0, 74, 72, 71, 0, 69, 0, 71, 72, 74, 0, 72, 0, 71, 0, 69, 67, 69, 71, 72, 0, 74, 72, 71, 69, 67, 0, 0, 0],
    harmony: [64, 0, 65, 0, 64, 0, 62, 0, 60, 0, 62, 0, 64, 0, 60, 0, 59, 0, 60, 0, 62, 0, 64, 0, 65, 0, 64, 0, 59, 0, 0, 0],
    bass: [48, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 40, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0],
  },
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let songTimer = 0;
let songStep = 0;
let songRoom = 0;
let songNext = 0;
let songPaused = false;
let noiseBuf: AudioBuffer | null = null;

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
      musicGain.gain.value = 0.22;
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.55;
      sfxGain.connect(master);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noise(context: AudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === context.sampleRate) return noiseBuf;
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  noiseBuf = buffer;
  return buffer;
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

function hat(when: number, vol: number) {
  const context = audio();
  if (!context || !musicGain) return;
  const src = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  src.buffer = noise(context);
  filter.type = "highpass";
  filter.frequency.value = 4200;
  gain.gain.setValueAtTime(vol, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(musicGain);
  src.start(when);
  src.stop(when + 0.06);
}

function playStep(song: Song, step: number, when: number) {
  if (!musicGain) return;
  const lead = song.lead[step % song.lead.length];
  const harmony = song.harmony[step % song.harmony.length];
  const bass = song.bass[step % song.bass.length];
  const beat = 60 / song.bpm / 2;
  if (lead) tone(midiHz(lead), beat * 0.92, "square", 0.07, musicGain, when);
  if (harmony) tone(midiHz(harmony), beat * 1.1, "square", 0.035, musicGain, when);
  if (bass) tone(midiHz(bass), beat * 1.6, "triangle", 0.09, musicGain, when);
  if (step % 4 === 2) hat(when, 0.03);
}

function tickSong() {
  const context = audio();
  const song = SONGS[songRoom];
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

export function sfx(kind: "jump" | "coin" | "hit" | "stomp" | "fly" | "bell" | "win" | "ui" | "pause") {
  const context = audio();
  if (!context || !sfxGain) return;
  const now = context.currentTime;
  if (kind === "jump") {
    tone(420, 0.09, "square", 0.16, sfxGain, now, 220);
    return;
  }
  if (kind === "coin") {
    tone(880, 0.07, "square", 0.14, sfxGain, now);
    tone(1320, 0.1, "square", 0.1, sfxGain, now + 0.05);
    return;
  }
  if (kind === "hit") {
    tone(180, 0.16, "square", 0.18, sfxGain, now, -80);
    return;
  }
  if (kind === "stomp") {
    tone(240, 0.08, "square", 0.14, sfxGain, now, -90);
    tone(520, 0.08, "triangle", 0.1, sfxGain, now + 0.04);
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
  if (kind === "pause") {
    tone(392, 0.08, "square", 0.1, sfxGain, now);
    return;
  }
  tone(kind === "ui" ? 520 : 440, 0.05, "square", 0.1, sfxGain, now);
}

export function startLevelSong(room: number) {
  const context = audio();
  if (!context) return;
  stopLevelSong();
  songRoom = SONGS[room] ? room : 1;
  songStep = 0;
  songPaused = false;
  songNext = context.currentTime + 0.05;
  songTimer = window.setInterval(tickSong, 40);
  tickSong();
}

export function pauseLevelSong(paused: boolean) {
  songPaused = paused;
  const context = audio();
  if (!context) return;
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
