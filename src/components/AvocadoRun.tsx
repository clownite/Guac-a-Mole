"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvocadoLogo } from "./Avocado";
import { calmTap } from "@/lib/haptic";
import {
  DAILY_ROOM_ID,
  ROOMS,
  ROOM_MS,
  STEP_MS,
  WORLD,
  applyInput,
  bossSize,
  createRun,
  entryCost,
  pickupRadius,
  roomInfo,
  stepRun,
  windAt,
  type RunInput,
  type RunState,
} from "@/lib/run";

type Phase = "map" | "story" | "count" | "play" | "scene" | "clear" | "over";

type Juice = {
  trail: { x: number; y: number; face: number }[];
  bursts: { x: number; y: number; life: number }[];
  squash: number;
  grounded: boolean;
  coins: number;
  hearts: number;
  hits: number;
  pit: boolean;
  scene: number;
};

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

const PATH = [
  { id: 1, x: 11.9, y: 87.9 },
  { id: 2, x: 26.1, y: 80 },
  { id: 3, x: 40, y: 86.1 },
  { id: 4, x: 53.9, y: 73.9 },
  { id: 5, x: 71.9, y: 66.1 },
  { id: 6, x: 83.9, y: 52.1 },
  { id: 7, x: 63.9, y: 43.9 },
  { id: 8, x: 40, y: 37.9 },
  { id: 9, x: 23.9, y: 26.1 },
  { id: 10, x: 48.1, y: 16.1 },
];
const DAILY_SPOT = { x: 83.9, y: 23.9 };

function WorldMap() {
  return (
    <svg className="world-map" viewBox="0 0 360 280" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="world-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ec8ff" />
          <stop offset="0.42" stopColor="#f3c27a" />
          <stop offset="1" stopColor="#1d6b45" />
        </linearGradient>
        <linearGradient id="world-night" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a2858" stopOpacity="0" />
          <stop offset="1" stopColor="#12081f" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="360" height="280" fill="url(#world-sky)" />
      <circle cx="312" cy="42" r="22" fill="#fff4b0" />
      <circle cx="312" cy="42" r="30" fill="#fff4b055" />
      <g className="world-cloud" fill="#fff8">
        <ellipse cx="58" cy="36" rx="28" ry="10" />
        <ellipse cx="78" cy="32" rx="18" ry="9" />
        <ellipse cx="168" cy="28" rx="24" ry="9" />
        <ellipse cx="188" cy="24" rx="14" ry="8" />
      </g>
      <path d="M0 150 C46 118 92 142 138 118 C190 90 236 128 286 104 C318 88 340 108 360 96 L360 280 L0 280 Z" fill="#2f8a52" />
      <path d="M0 186 C58 158 108 190 162 168 C220 144 268 182 318 158 C338 148 350 160 360 154 L360 280 L0 280 Z" fill="#1d6b45" />
      <path d="M0 228 C64 208 118 242 176 220 C236 198 292 236 360 214 L360 280 L0 280 Z" fill="#145032" />
      <path d="M0 262 C80 248 150 272 230 256 C290 246 330 262 360 252 L360 280 L0 280 Z" fill="#0f3d24" />
      <ellipse cx="196" cy="176" rx="70" ry="15" fill="#1a6f88" />
      <ellipse cx="196" cy="174" rx="54" ry="7" fill="#7ad7ff" opacity="0.55" />
      <ellipse cx="168" cy="178" rx="8" ry="4" fill="#c4b48a" />
      <ellipse cx="214" cy="180" rx="7" ry="3.5" fill="#c4b48a" />
      <rect x="158" y="164" width="76" height="10" rx="2" fill="#e0b15a" />
      <rect x="158" y="160" width="76" height="4" fill="#f0d7a0" />
      <rect x="164" y="158" width="7" height="22" fill="#8a5a22" />
      <rect x="221" y="158" width="7" height="22" fill="#8a5a22" />
      <g fill="#0f3d24">
        <circle cx="22" cy="232" r="16" />
        <circle cx="42" cy="224" r="18" />
        <circle cx="34" cy="242" r="14" />
        <rect x="30" y="238" width="5" height="20" fill="#6a3e18" />
        <circle cx="318" cy="236" r="15" />
        <circle cx="338" cy="228" r="17" />
        <rect x="326" y="236" width="5" height="18" fill="#6a3e18" />
      </g>
      <g fill="#f7ee00">
        <circle cx="18" cy="228" r="3" />
        <circle cx="40" cy="218" r="3" />
        <circle cx="48" cy="232" r="3" />
        <circle cx="314" cy="230" r="3" />
        <circle cx="336" cy="222" r="3" />
      </g>
      <path d="M104 214 C116 178 154 174 168 214 Z" fill="#7a3cff" />
      <path d="M116 214 C124 190 148 188 158 214 Z" fill="#d7b0ff" />
      <rect x="130" y="200" width="12" height="16" fill="#2a1058" />
      <path d="M246 196 L268 154 L290 196 Z" fill="#f0c27a" />
      <rect x="260" y="172" width="16" height="24" fill="#5a2c10" />
      <rect x="252" y="168" width="32" height="8" fill="#f7ee00" />
      <path d="M118 128 L150 78 L182 128 Z" fill="#6a8f4a" />
      <path d="M132 128 L150 96 L168 128 Z" fill="#d7ff9a" />
      <rect x="78" y="58" width="22" height="28" fill="#c9a36a" />
      <path d="M72 60 L89 42 L106 60 Z" fill="#00e7ed" />
      <rect x="84" y="70" width="10" height="16" fill="#2a1058" />
      <rect x="214" y="22" width="40" height="46" fill="#e8d7a2" />
      <rect x="204" y="36" width="14" height="32" fill="#d7c48a" />
      <rect x="250" y="36" width="14" height="32" fill="#d7c48a" />
      <path d="M202 38 L218 16 L234 38 Z" fill="#f000c8" />
      <path d="M228 24 L246 4 L264 24 Z" fill="#f000c8" />
      <rect x="228" y="46" width="14" height="22" fill="#3a1460" />
      <rect x="210" y="44" width="7" height="9" fill="#7ad7ff" />
      <rect x="252" y="44" width="7" height="9" fill="#7ad7ff" />
      <g fill="#f7ee00">
        <circle cx="292" cy="78" r="2" />
        <circle cx="318" cy="58" r="1.6" />
        <circle cx="338" cy="92" r="2" />
        <circle cx="268" cy="64" r="1.4" />
        <circle cx="330" cy="118" r="1.5" />
      </g>
      <rect x="248" y="0" width="112" height="168" fill="url(#world-night)" />
      <polyline
        points="43,246 94,224 144,241 194,207 259,185 302,146 230,123 144,106 86,73 173,45"
        fill="none"
        stroke="#f0c27a"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="43,246 94,224 144,241 194,207 259,185 302,146 230,123 144,106 86,73 173,45"
        fill="none"
        stroke="#fff1c4"
        strokeWidth="3"
        strokeDasharray="7 8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline points="173,45 302,67" fill="none" stroke="#7ad7ff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function GamePad({
  play,
  onLeft,
  onRight,
  onUp,
  onDown,
  onGreen,
  onRed,
  onSelect,
  onStart,
}: {
  play: boolean;
  onLeft: (down: boolean) => void;
  onRight: (down: boolean) => void;
  onUp: () => void;
  onDown: () => void;
  onGreen: () => void;
  onRed: () => void;
  onSelect: () => void;
  onStart: () => void;
}) {
  const hold = (side: "left" | "right", down: boolean) => {
    if (side === "left") onLeft(down);
    else onRight(down);
  };
  return (
    <div className={`gb-controls${play ? " play" : ""}`} aria-label="Comandi Game Boy">
      <div className="gb-dpad">
        <button type="button" className="gb-up" aria-label="Su" onPointerDown={onUp} />
        <button
          type="button"
          className="gb-left"
          aria-label="Sinistra"
          onPointerDown={() => hold("left", true)}
          onPointerUp={() => hold("left", false)}
          onPointerLeave={() => hold("left", false)}
          onPointerCancel={() => hold("left", false)}
        />
        <span className="gb-mid" />
        <button
          type="button"
          className="gb-right"
          aria-label="Destra"
          onPointerDown={() => hold("right", true)}
          onPointerUp={() => hold("right", false)}
          onPointerLeave={() => hold("right", false)}
          onPointerCancel={() => hold("right", false)}
        />
        <button type="button" className="gb-down" aria-label="Giù" onPointerDown={onDown} />
      </div>
      <div className="gb-side">
        <div className="gb-ab">
          <button type="button" className="gb-b" aria-label={play ? "Scatto" : "Chiudi il messaggio"} onPointerDown={onRed} />
          <button type="button" className="gb-a" aria-label={play ? "Salta" : "Entra"} onPointerDown={onGreen} />
        </div>
        <div className="gb-sys">
          <button type="button" className="gb-select" aria-label="Select" onPointerDown={onSelect} />
          <button type="button" className="gb-start" aria-label="Start" onPointerDown={onStart} />
        </div>
      </div>
    </div>
  );
}

function stepCursor(value: number, dir: -1 | 1) {
  if (value === DAILY_ROOM_ID) return dir < 0 ? 10 : DAILY_ROOM_ID;
  if (value >= 10 && dir > 0) return DAILY_ROOM_ID;
  return Math.max(1, Math.min(10, value + dir));
}

let audioCtx: AudioContext | null = null;

function beep(freq: number, dur = 0.08, vol = 0.045) {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {
    /* Il telefono può bloccare l'audio finché non c'è un tocco. */
  }
}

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
  { sky: ["#9be7c4", "#245848"], ground: "#143428", lip: "#d7ff9a" },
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
  } else if (room === 11) {
    ctx.fillStyle = "#fff4b0";
    ctx.beginPath();
    ctx.arc(292 - camera * 0.03, 54, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff66";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const y = 120 + i * 16;
      const x = wrapX(time * 36 + i * 40 - camera * 0.25, WORLD.width + 70) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20, y - 5, x + 40, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#2f8f5b";
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 70 - camera * 0.32, WORLD.width + 70) - 16;
      ctx.beginPath();
      ctx.moveTo(x, WORLD.ground);
      ctx.quadraticCurveTo(x + 18, WORLD.ground - 54, x + 36, WORLD.ground);
      ctx.fill();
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
  juice?: Juice,
) {
  drawBackdrop(ctx, state.room, state.camera, time);

  const wind = windAt(state.room, state.t);
  if (wind !== 0) {
    ctx.strokeStyle = "#fff6c8";
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const y = 88 + i * 24;
      const x = wrapX(time * (70 + wind * 1.4) + i * 52 - state.camera * 0.2, WORLD.width + 90) - 36;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 22 + wind * 0.25, y - 8, x + 52, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#140824cc";
    ctx.fillRect(WORLD.width / 2 - 54, 10, 108, 22);
    ctx.fillStyle = "#f7ee00";
    ctx.font = "700 13px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(wind >= 0 ? "Vento →" : "← Vento", WORLD.width / 2, 26);
  }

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

  for (const stone of state.stones) {
    const x = stone.x - state.camera;
    if (x > WORLD.width || x + stone.w < 0) continue;
    const y = WORLD.ground + stone.sink;
    ctx.fillStyle = stone.sink > 8 ? "#6d8f62" : "#c4b48a";
    ctx.beginPath();
    ctx.ellipse(x + stone.w / 2, y + 6, stone.w / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4ffe8";
    ctx.fillRect(x + 6, y, stone.w - 12, 3);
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
    const near = Math.hypot(pickup.x - state.x, pickup.y - (state.y - WORLD.playerH * 0.45));
    const hidden = state.room === 6 && near > pickupRadius(6) + 48;
    ctx.beginPath();
    ctx.fillStyle = hidden ? "#f7ee0033" : "#f7ee00";
    ctx.arc(x, pickup.y, hidden ? 6 : 10, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.pit && !state.pit.taken) {
    const x = state.pit.x - state.camera;
    if (x > -24 && x < WORLD.width + 24) {
      ctx.fillStyle = "#f7ee00";
      ctx.beginPath();
      ctx.ellipse(x, state.pit.y, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a5a12";
      ctx.beginPath();
      ctx.ellipse(x, state.pit.y + 2, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff6b0";
      ctx.fillRect(x - 3, state.pit.y - 10, 4, 4);
    }
  }

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    const x = foe.x - state.camera;
    if (x < -40 || x > WORLD.width + 40) continue;
    const drawH = foe.awake ? 42 : 28;
    const drawW = foe.awake ? 34 : 26;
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
    ctx.shadowBlur = state.boss.hits >= 2 ? 36 : state.boss.hurt > 0 ? 32 : 22;
    const bob = state.boss.hits >= 2 ? Math.sin(time * 10) * 4 : 0;
    const lift = state.boss.lift;
    if (bossArt) ctx.drawImage(bossArt, x, WORLD.ground - size.h - lift + bob, size.w, size.h);
    else if (logo && logo.complete) ctx.drawImage(logo, x, WORLD.ground - size.h - lift + bob, size.w, size.h);
    ctx.restore();
    ctx.fillStyle = "#140824";
    ctx.font = "700 14px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${3 - state.boss.hits}`, x + size.w / 2, WORLD.ground - size.h * 0.42 - lift);
    if (state.boss.hits >= 2) {
      ctx.fillStyle = "#f7ee00";
      ctx.font = "700 12px Fredoka, sans-serif";
      ctx.fillText("Fase 2", x + size.w / 2, WORLD.ground - size.h - lift - 8);
    }
    for (const shot of state.boss.shots) {
      if (!shot.alive) continue;
      const sx = shot.x - state.camera;
      if (sx < -16 || sx > WORLD.width + 16) continue;
      ctx.fillStyle = "#c4a06a";
      ctx.beginPath();
      ctx.ellipse(sx, shot.y, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6a3c18";
      ctx.beginPath();
      ctx.ellipse(sx, shot.y + 1, 3, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!state.boss) {
    const door = state.length - 70 - state.camera;
    ctx.fillStyle = "#00e7ed";
    ctx.fillRect(door, WORLD.ground - 64, 28, 64);
  }

  if (juice) {
    for (const ghost of juice.trail) {
      const gx = ghost.x - state.camera - WORLD.playerW / 2;
      const gy = ghost.y - WORLD.playerH;
      ctx.save();
      ctx.globalAlpha = 0.18;
      if (ghost.face < 0) {
        ctx.translate(gx + WORLD.playerW, gy);
        ctx.scale(-1, 1);
        if (logo && logo.complete && logo.naturalWidth > 0) ctx.drawImage(logo, 0, 0, WORLD.playerW, WORLD.playerH);
      } else if (logo && logo.complete && logo.naturalWidth > 0) {
        ctx.drawImage(logo, gx, gy, WORLD.playerW, WORLD.playerH);
      }
      ctx.restore();
    }
    for (const burst of juice.bursts) {
      const bx = burst.x - state.camera;
      ctx.save();
      ctx.globalAlpha = Math.max(0, burst.life);
      ctx.strokeStyle = "#f7ee00";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, burst.y, 8 + (1 - burst.life) * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  const drawW = WORLD.playerW;
  const drawH = WORLD.playerH;
  const squash = juice?.squash ?? 0;
  const scaleX = 1 + squash * 0.16;
  const scaleY = 1 - squash * 0.18;
  const x = state.x - state.camera;
  const y = state.y;
  ctx.save();
  if (state.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(x, y);
  ctx.scale(state.face < 0 ? -scaleX : scaleX, scaleY);
  if (logo && logo.complete && logo.naturalWidth > 0) ctx.drawImage(logo, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();

  ctx.fillStyle = state.hearts > 0 ? "#ff4d6d" : "#ffffff55";
  ctx.font = "700 16px Fredoka, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(state.hearts > 0 ? "♥" : "♡", 12, 24);
  if (state.boost > 0) {
    ctx.fillStyle = "#f7ee00";
    ctx.font = "700 13px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Salto alto", WORLD.width / 2, 24);
  }

  if (juice && juice.scene > 0) {
    ctx.fillStyle = "#120628cc";
    ctx.fillRect(24, 36, WORLD.width - 48, 78);
    ctx.fillStyle = "#f7ee00";
    ctx.font = "700 18px Fredoka, sans-serif";
    ctx.textAlign = "center";
    const line = state.room === 10
      ? "Il frutteto è salvo. Guacha torna a casa."
      : state.room === 5
        ? "Il guardiano lascia passare Guacha."
        : state.room === DAILY_ROOM_ID
          ? "La stanza del giorno è finita."
          : "Guacha saluta la stanza e va avanti.";
    ctx.fillText(line, WORLD.width / 2, 68);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 13px Fredoka, sans-serif";
    ctx.fillText("Un saltino, poi la mappa.", WORLD.width / 2, 92);
  }
}

export function AvocadoRun({
  best,
  cleared,
  guac,
  dailyDone,
  onClose,
  onStart,
  onFinish,
}: {
  best: number;
  cleared: number;
  guac: number;
  dailyDone: boolean;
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
  const [hud, setHud] = useState({ score: 0, coins: 0, hearts: 1 });
  const [result, setResult] = useState<RunFinish | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [paid, setPaid] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const runRef = useRef<{ token: string; seed: string; inputs: RunInput[]; taken: number; state: RunState } | null>(null);
  const held = useRef({ left: false, right: false });
  const juiceRef = useRef<Juice>({ trail: [], bursts: [], squash: 0, grounded: true, coins: 0, hearts: 1, hits: 0, pit: false, scene: 0 });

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
        setCursor((value) => stepCursor(value, 1));
      }
      if (event.code === "ArrowLeft" || event.code === "ArrowUp") {
        event.preventDefault();
        setCursor((value) => stepCursor(value, -1));
      }
      if (event.code === "Enter" || event.code === "Space" || event.code === "KeyZ") {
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
    if (phase !== "count" && phase !== "play" && phase !== "scene") return;
    const canvas = canvasRef.current;
    const run = runRef.current;
    if (!canvas || !run) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(WORLD.width * ratio);
    canvas.height = Math.round(WORLD.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const paint = () => drawRun(ctx, run.state, logoRef.current, bossArtRef.current, foeArtRef.current, foeEdgeRef.current, performance.now() / 1000, juiceRef.current);
    paint();
    if (phase === "scene") {
      let frame = 0;
      let alive = true;
      const started = performance.now();
      const tickScene = (now: number) => {
        if (!alive) return;
        juiceRef.current.scene = Math.min(1, (now - started) / 2400);
        while (run.state.won && run.state.celebrate > 0) stepRun(run.state);
        paint();
        if (now - started < 2400) frame = requestAnimationFrame(tickScene);
        else setPhase("clear");
      };
      frame = requestAnimationFrame(tickScene);
      return () => {
        alive = false;
        cancelAnimationFrame(frame);
      };
    }
    if (phase !== "play") return;

    let frame = 0;
    let last = performance.now();
    let acc = 0;
    let alive = true;
      let shown = { score: 0, coins: 0, hearts: 1 };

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
      beep(520, 0.07);
      calmTap();
    };
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === "keydown";
      if (event.repeat && down) return;
      if (event.code === "Enter" || event.code === "ShiftRight") {
        event.preventDefault();
        if (down) {
          held.current = { left: false, right: false };
          setHold("left", false);
          setHold("right", false);
          setPaused((value) => !value);
        }
        return;
      }
      if (pausedRef.current) return;
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        event.preventDefault();
        setHold("left", down);
      }
      if (event.code === "ArrowRight" || event.code === "KeyD") {
        event.preventDefault();
        setHold("right", down);
      }
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW" || event.code === "KeyZ") {
        event.preventDefault();
        if (down) jump(true);
      }
      if (event.code === "KeyX" || event.code === "ShiftLeft" || event.code === "KeyB") {
        event.preventDefault();
        if (down) {
          push("dash", true);
          beep(280, 0.07);
          calmTap();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    const tick = (now: number) => {
      if (!alive) return;
      if (pausedRef.current) {
        last = now;
        acc = 0;
        paint();
        frame = requestAnimationFrame(tick);
        return;
      }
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
      const juice = juiceRef.current;
      if (state.grounded && !juice.grounded) juice.squash = 1;
      if (!state.grounded && juice.grounded) juice.squash = -0.8;
      juice.grounded = state.grounded;
      juice.squash *= 0.82;
      if (Math.abs(juice.squash) < 0.04) juice.squash = 0;
      juice.trail.push({ x: state.x, y: state.y, face: state.face });
      if (juice.trail.length > 7) juice.trail.shift();
      if (state.coins > juice.coins) {
        juice.bursts.push({ x: state.x, y: state.y - WORLD.playerH * 0.45, life: 1 });
        juice.coins = state.coins;
        beep(760, 0.06);
      }
      if (state.hearts < juice.hearts) {
        juice.hearts = state.hearts;
        beep(160, 0.12);
      }
      const hits = state.boss?.hits ?? 0;
      if (hits > juice.hits) {
        juice.hits = hits;
        beep(180, 0.1);
      }
      if (state.pit?.taken && !juice.pit) {
        juice.pit = true;
        beep(880, 0.05);
        window.setTimeout(() => beep(660, 0.07), 70);
      }
      juice.bursts = juice.bursts.map((burst) => ({ ...burst, life: burst.life - 0.06 })).filter((burst) => burst.life > 0);
      while (state.won && state.celebrate > 0) stepRun(state);
      paint();
      if (shown.score !== state.score || shown.coins !== state.coins || shown.hearts !== state.hearts) {
        shown = { score: state.score, coins: state.coins, hearts: state.hearts };
        setHud(shown);
      }
      if (!state.alive || state.won || state.t * 1000 >= ROOM_MS) {
        alive = false;
        juice.scene = state.won ? 0.01 : 0;
        setPhase(state.won ? "scene" : "over");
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
    if (id === DAILY_ROOM_ID) {
      if (dailyDone) {
        setNote("La stanza del giorno è già fatta. Torna domani.");
        return;
      }
      setNote("");
      setRoom(id);
      setPhase("story");
      return;
    }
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
    setPaused(false);
    runRef.current = { token: started.token, seed: started.seed, inputs: [], taken: 0, state: createRun(started.seed, room) };
    juiceRef.current = { trail: [], bursts: [], squash: 0, grounded: true, coins: 0, hearts: 1, hits: 0, pit: false, scene: 0 };
    setHud({ score: 0, coins: 0, hearts: 1 });
    setPaid(Number(started.paid) || 0);
    setPhase("count");
  }

  const info = roomInfo(room);
  const sheet = (
    <div className="run-sheet" role="dialog" aria-label="Salto di Guacha">
      <div className={`run-panel${phase === "map" || phase === "count" || phase === "play" || phase === "scene" ? " tight" : ""}`}>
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
            <p>Muovi Guacha sul sentiero e premi il tasto verde per entrare.</p>
            {note ? <p className="err">{note}</p> : null}
            <div className="path-map" aria-label="Mappa delle stanze">
              <WorldMap />
              {ROOMS.map((item) => {
                const spot = PATH[item.id - 1];
                const locked = item.id > openRooms + 1;
                const done = item.id <= openRooms;
                return (
                  <button
                    key={item.id}
                    className={`path-node ${cursor === item.id ? "cursor" : ""} ${locked ? "locked" : ""} ${done ? "done" : ""} ${item.boss ? "boss" : ""}`}
                    type="button"
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    onClick={() => {
                      setCursor(item.id);
                      beep(420, 0.04);
                      choose(item.id);
                    }}
                  >
                    <b>{item.id}</b>
                  </button>
                );
              })}
              <button
                className={`path-node daily ${dailyDone ? "done" : ""} ${cursor === DAILY_ROOM_ID ? "cursor" : ""}`}
                type="button"
                style={{ left: `${DAILY_SPOT.x}%`, top: `${DAILY_SPOT.y}%` }}
                onClick={() => {
                  setCursor(DAILY_ROOM_ID);
                  beep(420, 0.04);
                  choose(DAILY_ROOM_ID);
                }}
              >
                <b>★</b>
              </button>
              <img
                className="path-walker"
                src="/logo.png"
                alt=""
                style={{
                  left: `${(cursor === DAILY_ROOM_ID ? DAILY_SPOT : PATH[Math.max(0, Math.min(9, cursor - 1))]).x}%`,
                  top: `${(cursor === DAILY_ROOM_ID ? DAILY_SPOT : PATH[Math.max(0, Math.min(9, cursor - 1))]).y}%`,
                }}
              />
            </div>
            <p className="note">{cursor === DAILY_ROOM_ID ? "Stanza del giorno" : roomInfo(cursor).name}. Record {best}. Entrata {cursor === DAILY_ROOM_ID ? 0 : entryCost(cursor)} Guac.</p>
            <GamePad
              play={false}
              onLeft={(down) => { if (down) { setCursor((value) => stepCursor(value, -1)); beep(360, 0.04); } }}
              onRight={(down) => { if (down) { setCursor((value) => stepCursor(value, 1)); beep(360, 0.04); } }}
              onUp={() => { setCursor((value) => stepCursor(value, 1)); beep(360, 0.04); }}
              onDown={() => { setCursor((value) => stepCursor(value, -1)); beep(360, 0.04); }}
              onGreen={() => { beep(520, 0.06); choose(cursor); }}
              onRed={() => setNote("")}
              onSelect={() => { setCursor(DAILY_ROOM_ID); beep(420, 0.05); }}
              onStart={() => { beep(520, 0.06); choose(cursor); }}
            />
          </div>
        ) : null}

        {phase === "story" ? (
          <div className="run-ready">
            <AvocadoLogo className="logo-img run-logo" alt="" />
            <p className="kicker">{room === DAILY_ROOM_ID ? "Oggi" : `Stanza ${info.id}`}</p>
            <h3>{info.name}</h3>
            <p>{info.story}</p>
            <p className="note">{info.rule}</p>
            <p className="note">{room === DAILY_ROOM_ID ? "La stanza del giorno è gratis. Se cadi, non perdi Guac e puoi rifarla. La prima vittoria di oggi dà 4 Guac." : `Per entrare paghi ${entryCost(room)} Guac. ${guac <= 0 ? "Con 0 Guac entri lo stesso." : guac < entryCost(room) ? `Ora ne hai ${guac}, quindi paghi ${guac}.` : `Ora ne hai ${guac}.`} Croce per muoverti, tasto verde per saltare, tasto rosso per lo scatto. Start mette in pausa. Hai un cuore: il primo colpo ti riporta indietro. Il nocciolo d'oro alza il salto per qualche secondo. Sopra un seme, il salto lo ferma. Se cadi senza cuore, perdi 2 Guac, e 3 nella stanza 10. Al massimo 8 Guac al giorno per le cadute.`}</p>
            {note ? <p className="err">{note}</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { void begin(); }}>Entra</button>
            <button className="btn ghost" type="button" onClick={() => setPhase("map")}>Mappa</button>
          </div>
        ) : null}

        {phase === "clear" || phase === "over" ? (
          <div className="run-ready">
            <AvocadoLogo className={`logo-img run-logo ${phase === "clear" ? "happy-hop" : ""}`} alt="" />
            <p className="run-score">{result?.score ?? hud.score}</p>
            <p>{phase === "clear" ? (room === 10 ? "Il frutteto è salvo. Guacha fa un saltino felice." : room === DAILY_ROOM_ID ? "Stanza del giorno finita." : "Stanza finita.") : room === DAILY_ROOM_ID ? "Guacha è caduto. La stanza del giorno si può rifare." : "Guacha è caduto."}</p>
            {result?.gained ? <p>Hai guadagnato {result.gained} Guac</p> : null}
            {result?.lost ? <p>Hai perso {result.lost} Guac</p> : null}
            {note ? <p className="err">{note}</p> : null}
            {busy ? <p className="note">Salvo il punteggio…</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => setPhase("map")}>
              {room === 10 && phase === "clear" ? "Ricomincia dalla mappa" : "Torna alla mappa"}
            </button>
          </div>
        ) : null}

        {phase === "count" || phase === "play" || phase === "scene" ? (
          <div className="run-play">
            <div className="run-hud">
              <span><b>{hud.score}</b> punti</span>
              <span><b>{hud.coins}</b> Guac</span>
              <span><b>{hud.hearts > 0 ? "♥" : "♡"}</b> cuore</span>
              <span><b>{room === DAILY_ROOM_ID ? "Oggi" : room}</b> stanza</span>
            </div>
            <p className="run-rule">{info.rule}</p>
            <div className="run-stage">
              <canvas ref={canvasRef} className="run-canvas" width={WORLD.width} height={WORLD.height} />
              {phase === "count" ? <div className="run-count">{count}</div> : null}
              {paused && phase === "play" ? <div className="run-count">Pausa</div> : null}
              {phase === "count" && paid !== null ? (
                <p className="run-paid">{paid > 0 ? `Hai pagato ${paid} Guac. Ti restano ${guac}.` : "Sei entrato senza pagare Guac."}</p>
              ) : null}
            </div>
            {phase !== "scene" ? (
              <GamePad
                play
                onLeft={(down) => { if (!pausedRef.current) pushHold("left", down); }}
                onRight={(down) => { if (!pausedRef.current) pushHold("right", down); }}
                onUp={() => { if (!pausedRef.current) pushHold("jump", true); }}
                onDown={() => { if (!pausedRef.current) pushHold("dash", true); }}
                onGreen={() => { if (!pausedRef.current) pushHold("jump", true); }}
                onRed={() => { if (!pausedRef.current) pushHold("dash", true); }}
                onSelect={() => {
                  if (phase !== "play") return;
                  held.current = { left: false, right: false };
                  pushHold("left", false);
                  pushHold("right", false);
                  setPaused((value) => !value);
                }}
                onStart={() => {
                  if (phase !== "play") return;
                  held.current = { left: false, right: false };
                  pushHold("left", false);
                  pushHold("right", false);
                  setPaused((value) => !value);
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );

  function pushHold(key: RunInput["key"], down: boolean) {
    const run = runRef.current;
    if (!run || phase !== "play" || pausedRef.current) return;
    if (key === "left" || key === "right") {
      if (held.current[key] === down) return;
      held.current[key] = down;
    }
    if (key === "jump" || key === "dash") {
      if (!down) return;
      run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down: true });
      beep(key === "jump" ? 520 : 280, 0.07);
      calmTap();
      return;
    }
    run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down });
  }

  return createPortal(sheet, document.body);
}
