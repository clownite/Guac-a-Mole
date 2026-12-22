"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvocadoLogo } from "./Avocado";
import { calmTap } from "@/lib/haptic";
import {
  ROOMS,
  ROOM_MS,
  STEP_MS,
  WORLD,
  applyInput,
  bossSize,
  createRun,
  entryCost,
  roomInfo,
  stepRun,
  type RunInput,
  type RunState,
} from "@/lib/run";

type Phase = "map" | "story" | "count" | "play" | "clear" | "over";

export type RunFinish = {
  score: number;
  gained: number;
  lost: number;
  best: number;
  coins: number;
  won?: boolean;
  cleared?: number;
  error?: string;
};

const SCENES = [
  { sky: ["#7dcea0", "#1d6b45"], ground: "#1a3d24", lip: "#d7ff9a" },
  { sky: ["#f0b36a", "#6a3048"], ground: "#2a1810", lip: "#f0c27a" },
  { sky: ["#c58cff", "#3a1460"], ground: "#220c38", lip: "#e0b0ff" },
  { sky: ["#7eb6e8", "#102848"], ground: "#0c1c30", lip: "#7ad7ff" },
  { sky: ["#f0c27a", "#5a2c10"], ground: "#2a160c", lip: "#ffd27a" },
  { sky: ["#243868", "#050814"], ground: "#0a1020", lip: "#9ad0ff" },
  { sky: ["#7ad7c8", "#0c3c40"], ground: "#0a2828", lip: "#7dffd2" },
  { sky: ["#ffb08a", "#5a2840"], ground: "#2a1420", lip: "#ffd0a0" },
  { sky: ["#b9a0ff", "#241448"], ground: "#180c30", lip: "#d0b0ff" },
  { sky: ["#ff8ad8", "#3a0c28"], ground: "#1c0818", lip: "#ff8ad8" },
];

function wrapX(value: number, span: number) {
  return ((value % span) + span) % span;
}

function drawBackdrop(ctx: CanvasRenderingContext2D, room: number, camera: number, time: number) {
  const scene = SCENES[Math.max(0, Math.min(SCENES.length - 1, room - 1))];
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, scene.sky[0]);
  sky.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  if (room === 1) {
    ctx.fillStyle = "#fff4b0";
    ctx.beginPath();
    ctx.arc(286 - camera * 0.04, 58 + Math.sin(time * 0.4) * 4, 26, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 70 - camera * 0.2 - time * 10, WORLD.width + 80) - 30;
      const y = 70 + Math.sin(time * 0.8 + i) * 10;
      ctx.fillStyle = "#ffffff55";
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2f8f5b";
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 58 - camera * 0.35, WORLD.width + 70) - 20;
      const sway = Math.sin(time * 1.2 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, WORLD.ground);
      ctx.quadraticCurveTo(x + 16 + sway, WORLD.ground - 70, x + 34, WORLD.ground);
      ctx.fill();
    }
  } else if (room === 2) {
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 90 - camera * 0.22 - time * 8, WORLD.width + 100) - 40;
      ctx.fillStyle = "#ffffff33";
      ctx.beginPath();
      ctx.ellipse(x, 48 + (i % 3) * 16, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#f0c27a88";
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let x = 0; x <= WORLD.width; x += 16) {
      const y = 250 + Math.sin((x + camera * 0.4 + time * 12) * 0.02) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#8a4a28";
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 64 - camera * 0.5, WORLD.width + 50) - 16;
      ctx.beginPath();
      ctx.ellipse(x, WORLD.ground - 10, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 3) {
    ctx.strokeStyle = "#ffffff33";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 78 - camera * 0.15 - time * 6, WORLD.width + 80) - 20;
      ctx.strokeRect(x, 24, 54, 150);
    }
    ctx.fillStyle = "#8a46c8";
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 62 - camera * 0.4, WORLD.width + 60) - 10;
      const drop = 40 + Math.sin(time * 1.4 + i) * 12;
      ctx.fillRect(x, 30, 3, drop);
      ctx.beginPath();
      ctx.ellipse(x + 1, 30 + drop, 8, 12, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 4) {
    ctx.fillStyle = "#d9f4ff";
    ctx.beginPath();
    ctx.arc(70, 52, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#9ad0ff88";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      const base = wrapX(i * 120 - camera * 0.3, WORLD.width + 120) - 40;
      ctx.moveTo(base, 90);
      ctx.quadraticCurveTo(base + 50, 150 + Math.sin(time + i) * 8, base + 110, 90);
      ctx.stroke();
    }
    ctx.fillStyle = "#1a6a88";
    for (let band = 0; band < 3; band += 1) {
      ctx.beginPath();
      ctx.moveTo(0, WORLD.ground);
      for (let x = 0; x <= WORLD.width; x += 12) {
        const y = WORLD.ground - 28 - band * 16 + Math.sin((x + time * (28 + band * 10) + camera * 0.2) * 0.05) * 6;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(WORLD.width, WORLD.ground);
      ctx.fill();
    }
  } else if (room === 5) {
    const glow = ctx.createRadialGradient(180, 80, 10, 180, 90, 120);
    glow.addColorStop(0, "#ffe08a88");
    glow.addColorStop(1, "#ffe08a00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WORLD.width, 220);
    ctx.fillStyle = "#8a4a18";
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 92 - camera * 0.28, WORLD.width + 90) - 20;
      ctx.fillRect(x, WORLD.ground - 120, 22, 120);
      ctx.fillRect(x - 6, WORLD.ground - 132, 34, 14);
    }
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 48 - camera * 0.5 + time * 16, WORLD.width + 40) - 10;
      const y = 120 + Math.sin(time * 1.6 + i) * 28;
      ctx.fillStyle = "#ffe08aaa";
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 6) {
    ctx.fillStyle = "#f4f7ff";
    ctx.beginPath();
    ctx.arc(280, 54, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#10183a";
    ctx.beginPath();
    ctx.arc(288, 50, 14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 18; i += 1) {
      const x = wrapX(i * 37 - camera * 0.08, WORLD.width);
      const y = 24 + ((i * 19) % 110);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.sin(time * 2 + i) * 0.25})`;
      ctx.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 58 - camera * 0.4 + Math.sin(time + i) * 20, WORLD.width + 40) - 10;
      const y = 160 + Math.sin(time * 1.3 + i) * 24;
      ctx.fillStyle = "#f7ee00aa";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 7) {
    for (let band = 0; band < 4; band += 1) {
      ctx.strokeStyle = band % 2 ? "#7dffd266" : "#d8fff288";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= WORLD.width; x += 10) {
        const y = 180 + band * 28 + Math.sin((x + time * (36 + band * 8) - camera * 0.25) * 0.04) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#1a7a78";
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i += 1) {
      const x = wrapX(i * 46 - camera * 0.45, WORLD.width + 40) - 8;
      const sway = Math.sin(time * 1.5 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(x, WORLD.ground);
      ctx.quadraticCurveTo(x + sway, WORLD.ground - 36, x + sway * 0.4, WORLD.ground - 62);
      ctx.stroke();
    }
  } else if (room === 8) {
    ctx.fillStyle = "#ffd0a0";
    ctx.beginPath();
    ctx.arc(64, 70, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a84858";
    ctx.beginPath();
    ctx.moveTo(0, WORLD.ground);
    for (let x = 0; x <= WORLD.width; x += 16) {
      ctx.lineTo(x, WORLD.ground - 70 - Math.sin((x + camera * 0.2 + time * 6) * 0.015) * 22);
    }
    ctx.lineTo(WORLD.width, WORLD.ground);
    ctx.fill();
    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const y = 110 + i * 18;
      const x = wrapX(time * 40 + i * 50 - camera * 0.3, WORLD.width + 80) - 40;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 24, y - 6, x + 48, y);
      ctx.stroke();
    }
  } else if (room === 9) {
    ctx.fillStyle = "#5a38a8";
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 78 - camera * 0.3, WORLD.width + 80) - 20;
      ctx.fillRect(x + 16, WORLD.ground - 70, 8, 70);
      ctx.beginPath();
      ctx.arc(x + 20, WORLD.ground - 86, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 50 - camera * 0.55 + time * 14, WORLD.width + 40) - 10;
      const y = wrapX(time * 28 + i * 36, WORLD.ground - 40);
      ctx.fillStyle = "#f0c27acc";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const glow = ctx.createRadialGradient(180, 70, 8, 180, 80, 140);
    glow.addColorStop(0, "#ff8ad888");
    glow.addColorStop(1, "#ff8ad800");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WORLD.width, 240);
    ctx.fillStyle = "#a02068";
    for (let i = 0; i < 4; i += 1) {
      const x = wrapX(i * 110 - camera * 0.22, WORLD.width + 110) - 30;
      ctx.fillRect(x, WORLD.ground - 128, 42, 128);
      ctx.fillRect(x - 8, WORLD.ground - 146, 58, 18);
      ctx.fillRect(x + 4, WORLD.ground - 162, 10, 16);
      ctx.fillRect(x + 28, WORLD.ground - 162, 10, 16);
    }
    for (let i = 0; i < 10; i += 1) {
      const x = wrapX(i * 42 - camera * 0.5 + Math.sin(time + i) * 12, WORLD.width + 30) - 8;
      const y = wrapX(time * 22 + i * 28, WORLD.ground - 30);
      ctx.fillStyle = "#ffb0e0aa";
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, time + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
  ctx.fillStyle = scene.lip;
  ctx.fillRect(0, WORLD.ground, WORLD.width, 4);
}

function tintLogo(logo: HTMLImageElement, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = logo.naturalWidth;
  canvas.height = logo.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(logo, 0, 0);
  ctx.globalCompositeOperation = "color";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(logo, 0, 0);
  return canvas;
}

function darkLogo(logo: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = logo.naturalWidth;
  canvas.height = logo.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(logo, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "#6d8f62";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "#10201666";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(logo, 0, 0);
  return canvas;
}

function outlineLogo(logo: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = logo.naturalWidth;
  canvas.height = logo.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(logo, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#d7ff9a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function drawRun(
  ctx: CanvasRenderingContext2D,
  state: RunState,
  logo: HTMLImageElement | null,
  bossArt: HTMLCanvasElement | null,
  foeArt: HTMLCanvasElement | null,
  foeEdge: HTMLCanvasElement | null,
  time: number,
) {
  drawBackdrop(ctx, state.room, state.camera, time);

  for (const gap of state.gaps) {
    const x = gap.x - state.camera;
    if (x > WORLD.width || x + gap.w < 0) continue;
    ctx.fillStyle = "#000000";
    ctx.fillRect(x, WORLD.ground, gap.w, WORLD.height - WORLD.ground);
    ctx.fillStyle = "#ffffff22";
    ctx.fillRect(x + 8, WORLD.ground + 10, Math.max(0, gap.w - 16), 3);
    ctx.fillStyle = "#f4ffe8";
    ctx.fillRect(x - 4, WORLD.ground - 2, 5, 18);
    ctx.fillRect(x + gap.w - 1, WORLD.ground - 2, 5, 18);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 3, WORLD.ground, 3, 4);
    ctx.fillRect(x + gap.w, WORLD.ground, 3, 4);
  }

  for (const spike of state.spikes) {
    const x = spike.x - state.camera;
    if (x < -30 || x > WORLD.width + 30) continue;
    ctx.fillStyle = "#f000c8";
    ctx.beginPath();
    ctx.moveTo(x, WORLD.ground);
    ctx.lineTo(x + spike.w / 2, WORLD.ground - 18);
    ctx.lineTo(x + spike.w, WORLD.ground);
    ctx.fill();
  }

  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const x = pickup.x - state.camera;
    if (x < -20 || x > WORLD.width + 20) continue;
    ctx.beginPath();
    ctx.fillStyle = "#f7ee00";
    ctx.arc(x, pickup.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    const x = foe.x - state.camera;
    if (x < -40 || x > WORLD.width + 40) continue;
    const drawH = 42;
    const drawW = 34;
    const drawX = x + foe.w / 2 - drawW / 2;
    const drawY = WORLD.ground - drawH;
    ctx.save();
    const paintFoe = (dx: number, dy: number) => {
      if (foeEdge) {
        ctx.drawImage(foeEdge, dx - 1, dy - 1, drawW + 2, drawH + 2);
      }
      if (foeArt) ctx.drawImage(foeArt, dx, dy, drawW, drawH);
      else if (logo && logo.complete) ctx.drawImage(logo, dx, dy, drawW, drawH);
    };
    if (foe.dir < 0) {
      ctx.translate(drawX + drawW, drawY);
      ctx.scale(-1, 1);
      paintFoe(0, 0);
    } else {
      paintFoe(drawX, drawY);
    }
    ctx.restore();
  }

  if (state.boss?.alive) {
    const size = bossSize(state.room);
    const x = state.boss.x - state.camera;
    const glow = state.room >= 10 ? "#f000c8" : "#f7ee00";
    ctx.save();
    const halo = ctx.createRadialGradient(x + size.w / 2, WORLD.ground - size.h * 0.55, 8, x + size.w / 2, WORLD.ground - size.h * 0.5, size.w * 0.85);
    halo.addColorStop(0, state.room >= 10 ? "#ff8ad866" : "#ffe08a66");
    halo.addColorStop(1, "#00000000");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x + size.w / 2, WORLD.ground - size.h * 0.5, size.w * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = glow;
    ctx.shadowBlur = state.boss.hurt > 0 ? 32 : 22;
    if (bossArt) ctx.drawImage(bossArt, x, WORLD.ground - size.h, size.w, size.h);
    else if (logo && logo.complete) ctx.drawImage(logo, x, WORLD.ground - size.h, size.w, size.h);
    ctx.restore();
    ctx.fillStyle = "#140824";
    ctx.font = "700 14px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${3 - state.boss.hits}`, x + size.w / 2, WORLD.ground - size.h * 0.42);
  }

  if (!state.boss) {
    const door = state.length - 70 - state.camera;
    ctx.fillStyle = "#00e7ed";
    ctx.fillRect(door, WORLD.ground - 64, 28, 64);
  }

  const drawW = WORLD.playerW;
  const drawH = WORLD.playerH;
  const x = state.x - state.camera - drawW / 2;
  const y = state.y - drawH;
  ctx.save();
  if (state.face < 0) {
    ctx.translate(x + drawW, y);
    ctx.scale(-1, 1);
    if (logo && logo.complete && logo.naturalWidth > 0) ctx.drawImage(logo, 0, 0, drawW, drawH);
  } else if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.drawImage(logo, x, y, drawW, drawH);
  }
  ctx.restore();
}

export function AvocadoRun({
  best,
  cleared,
  guac,
  onClose,
  onStart,
  onFinish,
}: {
  best: number;
  cleared: number;
  guac: number;
  onClose: () => void;
  onStart: (room: number) => Promise<{ token?: string; seed?: string; room?: number; cleared?: number; paid?: number; error?: string }>;
  onFinish: (token: string, inputs: RunInput[]) => Promise<RunFinish>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const bossArtRef = useRef<HTMLCanvasElement | null>(null);
  const foeArtRef = useRef<HTMLCanvasElement | null>(null);
  const foeEdgeRef = useRef<HTMLCanvasElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const [phase, setPhase] = useState<Phase>("map");
  const [cursor, setCursor] = useState(Math.min(10, cleared + 1));
  const [openRooms, setOpenRooms] = useState(cleared);
  const [room, setRoom] = useState(1);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, coins: 0 });
  const [result, setResult] = useState<RunFinish | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [paid, setPaid] = useState<number | null>(null);
  const runRef = useRef<{ token: string; seed: string; inputs: RunInput[]; taken: number; state: RunState } | null>(null);
  const held = useRef({ left: false, right: false });

  useEffect(() => {
    const image = new Image();
    image.src = "/logo.png";
    image.decoding = "async";
    logoRef.current = image;
    const paintFoe = () => {
      if (!image.naturalWidth) return;
      foeArtRef.current = darkLogo(image);
      foeEdgeRef.current = outlineLogo(image);
    };
    if (image.complete && image.naturalWidth) paintFoe();
    else image.addEventListener("load", paintFoe);
    return () => image.removeEventListener("load", paintFoe);
  }, []);

  useEffect(() => {
    const image = logoRef.current;
    if (!image || (room !== 5 && room !== 10)) {
      bossArtRef.current = null;
      return;
    }
    const paintBoss = () => {
      if (!image.naturalWidth) return;
      bossArtRef.current = tintLogo(image, room >= 10 ? "#f000c8" : "#f7ee00");
    };
    if (image.complete && image.naturalWidth) paintBoss();
    else image.addEventListener("load", paintBoss);
    return () => image.removeEventListener("load", paintBoss);
  }, [room]);

  useEffect(() => {
    if (phase !== "map") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "ArrowRight" || event.code === "ArrowDown") {
        event.preventDefault();
        setCursor((value) => Math.min(10, value + 1));
      }
      if (event.code === "ArrowLeft" || event.code === "ArrowUp") {
        event.preventDefault();
        setCursor((value) => Math.max(1, value - 1));
      }
      if (event.code === "Enter" || event.code === "Space") {
        event.preventDefault();
        choose(cursor);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, cursor, openRooms]);

  useEffect(() => {
    if (phase !== "count") return;
    setCount(3);
    const timers = [1, 2].map((step) => window.setTimeout(() => setCount(3 - step), step * 700));
    const go = window.setTimeout(() => setPhase("play"), 2100);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(go);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "count" && phase !== "play") return;
    const canvas = canvasRef.current;
    const run = runRef.current;
    if (!canvas || !run) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(WORLD.width * ratio);
    canvas.height = Math.round(WORLD.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const paint = () => drawRun(ctx, run.state, logoRef.current, bossArtRef.current, foeArtRef.current, foeEdgeRef.current, performance.now() / 1000);
    paint();
    if (phase !== "play") return;

    let frame = 0;
    let last = performance.now();
    let acc = 0;
    let alive = true;
    let shown = { score: 0, coins: 0 };

    const push = (key: RunInput["key"], down: boolean) => {
      const current = runRef.current;
      if (!current || !alive) return;
      current.inputs.push({ t: Math.floor(current.state.t * 1000), key, down });
    };
    const setHold = (key: "left" | "right", down: boolean) => {
      if (held.current[key] === down) return;
      held.current[key] = down;
      push(key, down);
    };
    const jump = (down: boolean) => {
      if (!down) return;
      push("jump", true);
      calmTap();
    };
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === "keydown";
      if (event.repeat && down) return;
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        event.preventDefault();
        setHold("left", down);
      }
      if (event.code === "ArrowRight" || event.code === "KeyD") {
        event.preventDefault();
        setHold("right", down);
      }
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
        event.preventDefault();
        if (down) jump(true);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    const tick = (now: number) => {
      if (!alive) return;
      acc += Math.min(100, now - last);
      last = now;
      const state = run.state;
      while (acc >= STEP_MS && state.alive && !state.won && state.t * 1000 < ROOM_MS) {
        const time = state.t * 1000;
        while (run.taken < run.inputs.length && run.inputs[run.taken].t <= time + 0.6) {
          applyInput(state, run.inputs[run.taken]);
          run.taken += 1;
        }
        stepRun(state);
        acc -= STEP_MS;
      }
      while (state.won && state.celebrate > 0) stepRun(state);
      drawRun(ctx, state, logoRef.current, bossArtRef.current, foeArtRef.current, foeEdgeRef.current, performance.now() / 1000);
      if (shown.score !== state.score || shown.coins !== state.coins) {
        shown = { score: state.score, coins: state.coins };
        setHud(shown);
      }
      if (!state.alive || state.won || state.t * 1000 >= ROOM_MS) {
        alive = false;
        setPhase(state.won ? "clear" : "over");
        setBusy(true);
        finishRef.current(run.token, run.inputs).then((done) => {
          setBusy(false);
          setResult(done);
          if (typeof done.cleared === "number") setOpenRooms(done.cleared);
          if (done.error) setNote(done.error);
        }).catch(() => {
          setBusy(false);
          setNote("Il punteggio non si è salvato. Riprova.");
        });
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [phase]);

  function choose(id: number) {
    if (id > openRooms + 1) {
      setNote("Prima finisci la stanza precedente.");
      return;
    }
    setNote("");
    setRoom(id);
    setPhase("story");
  }

  async function begin() {
    setBusy(true);
    setNote("");
    setResult(null);
    setPaid(null);
    const started = await onStart(room);
    setBusy(false);
    if (!started.token || !started.seed) {
      setNote(started.error || "La partita non è partita. Riprova.");
      return;
    }
    held.current = { left: false, right: false };
    runRef.current = { token: started.token, seed: started.seed, inputs: [], taken: 0, state: createRun(started.seed, room) };
    setHud({ score: 0, coins: 0 });
    setPaid(Number(started.paid) || 0);
    setPhase("count");
  }

  const info = roomInfo(room);
  const sheet = (
    <div className="run-sheet" role="dialog" aria-label="Salto di Guacha">
      <div className="run-panel">
        <div className="run-top">
          <div>
            <p className="kicker">Storia degli avocado</p>
            <h2>Salto di Guacha</h2>
            <b className="run-wallet">{guac} Guac</b>
          </div>
          <button className="run-close" type="button" onClick={onClose}>Chiudi</button>
        </div>

        {phase === "map" ? (
          <div className="run-map">
            <p>Muovi il cursore e scegli una stanza. Alla 5 e alla 10 c&apos;è un boss: tre salti sulla testa.</p>
            <div className="room-grid">
              {ROOMS.map((item) => {
                const locked = item.id > openRooms + 1;
                return (
                  <button
                    key={item.id}
                    className={`room-cell ${cursor === item.id ? "cursor" : ""} ${locked ? "locked" : ""} ${item.boss ? "boss" : ""}`}
                    type="button"
                    onClick={() => {
                      setCursor(item.id);
                      choose(item.id);
                    }}
                  >
                    <b>{item.id}</b>
                    <span>{item.boss ? item.boss : item.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="map-pad" aria-label="Cursore">
              <button type="button" onClick={() => setCursor((value) => Math.max(1, value - 1))}>Su</button>
              <button type="button" onClick={() => setCursor((value) => Math.min(10, value + 1))}>Giù</button>
              <button type="button" className="btn" onClick={() => choose(cursor)}>Scegli</button>
            </div>
            <p className="note">Cursore sulla stanza {cursor}. Record di oggi: {best}. Entrare costa {entryCost(cursor)} Guac. Con 0 Guac puoi ancora entrare.</p>
            {note ? <p className="err">{note}</p> : null}
          </div>
        ) : null}

        {phase === "story" ? (
          <div className="run-ready">
            <AvocadoLogo className="logo-img run-logo" alt="" />
            <p className="kicker">Stanza {info.id}</p>
            <h3>{info.name}</h3>
            <p>{info.story}</p>
            <p className="note">Per entrare paghi {entryCost(room)} Guac. {guac <= 0 ? "Con 0 Guac entri lo stesso." : guac < entryCost(room) ? `Ora ne hai ${guac}, quindi paghi ${guac}.` : `Ora ne hai ${guac}.`} Frecce o tasti per muoverti. Su o il tasto Salta per saltare. Sopra un seme, il salto lo ferma. Se cadi, perdi 2 Guac, e 3 nella stanza 10. Al massimo 8 Guac al giorno per le cadute.</p>
            {note ? <p className="err">{note}</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { void begin(); }}>Entra</button>
            <button className="btn ghost" type="button" onClick={() => setPhase("map")}>Mappa</button>
          </div>
        ) : null}

        {phase === "clear" || phase === "over" ? (
          <div className="run-ready">
            <AvocadoLogo className={`logo-img run-logo ${phase === "clear" ? "happy-hop" : ""}`} alt="" />
            <p className="run-score">{result?.score ?? hud.score}</p>
            <p>{phase === "clear" ? (room === 10 ? "Il frutteto è salvo. Guacha fa un saltino felice." : "Stanza finita.") : "Guacha è caduto."}</p>
            {result?.gained ? <p>Hai guadagnato {result.gained} Guac</p> : null}
            {result?.lost ? <p>Hai perso {result.lost} Guac</p> : null}
            {note ? <p className="err">{note}</p> : null}
            {busy ? <p className="note">Salvo il punteggio…</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => setPhase("map")}>
              {room === 10 && phase === "clear" ? "Ricomincia dalla mappa" : "Torna alla mappa"}
            </button>
          </div>
        ) : null}

        {phase === "count" || phase === "play" ? (
          <>
            <div className="run-hud">
              <span><b>{hud.score}</b> punti</span>
              <span><b>{hud.coins}</b> Guac</span>
              <span><b>{room}</b> stanza</span>
            </div>
            <div className="run-stage">
              <canvas ref={canvasRef} className="run-canvas" width={WORLD.width} height={WORLD.height} />
              {phase === "count" ? <div className="run-count">{count}</div> : null}
              {phase === "count" && paid !== null ? (
                <p className="run-paid">{paid > 0 ? `Hai pagato ${paid} Guac. Ti restano ${guac}.` : "Sei entrato senza pagare Guac."}</p>
              ) : null}
            </div>
            <div className="play-pad">
              <button type="button" onPointerDown={() => pushHold("left", true)} onPointerUp={() => pushHold("left", false)} onPointerLeave={() => pushHold("left", false)}>Sinistra</button>
              <button type="button" onPointerDown={() => pushHold("jump", true)}>Salta</button>
              <button type="button" onPointerDown={() => pushHold("right", true)} onPointerUp={() => pushHold("right", false)} onPointerLeave={() => pushHold("right", false)}>Destra</button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );

  function pushHold(key: RunInput["key"], down: boolean) {
    const run = runRef.current;
    if (!run || phase !== "play") return;
    if (key === "left" || key === "right") {
      if (held.current[key] === down) return;
      held.current[key] = down;
    }
    run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down: key === "jump" ? true : down });
    if (key === "jump") calmTap();
  }

  return createPortal(sheet, document.body);
}
