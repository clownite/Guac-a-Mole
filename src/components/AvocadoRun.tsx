"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvocadoLogo } from "./Avocado";
import { DAILY_SPOT, ROOM_PATH, RoomAtlas, WORLD_SPOTS } from "./WorldAtlas";
import { calmTap } from "@/lib/haptic";
import { pauseLevelSong, sfx, startDoorOpenSong, startDoorSong, startLevelSong, stopLevelSong, unlockAudio } from "@/lib/chiptune";
import { cardById } from "@/lib/data";
import {
  DAILY_ROOM_ID,
  POLE_H,
  ROOM_MS,
  STEP_MS,
  LAST_ROOM,
  WORLD,
  WORLDS,
  applyInput,
  bossFruit,
  bossSize,
  createRun,
  entryCost,
  inWater,
  pickupRadius,
  poleX,
  WATER_END,
  WATER_START,
  WATER_SURFACE,
  roomInfo,
  stepRun,
  levelOf,
  roomId,
  windAt,
  worldOf,
  type RunInput,
  type RunState,
  FRUIT_COUNT,
  FRUIT_FILES,
  FRUIT_GLOW,
} from "@/lib/run";

type Phase = "map" | "story" | "count" | "play" | "scene" | "short" | "clear" | "over";

type Juice = {
  bursts: { x: number; y: number; life: number }[];
  squash: number;
  grounded: boolean;
  coins: number;
  hearts: number;
  heartsTaken: number;
  hits: number;
  fly: boolean;
  scene: number;
  bell: boolean;
  breaks: number;
  fall: number;
  foes: number;
  intro: boolean;
  cheer: boolean;
};

export type RunFinish = {
  score: number;
  gained: number;
  lost: number;
  best: number;
  coins: number;
  won?: boolean;
  cleared?: number;
  doorCoins?: number;
  doorOpened?: boolean;
  fruitCard?: string | null;
  worldsReset?: boolean;
  error?: string;
};

const PATH = ROOM_PATH;

type PadDir = "left" | "right" | "up" | "down";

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
  onUp: (down: boolean) => void;
  onDown: (down: boolean) => void;
  onGreen: (down: boolean) => void;
  onRed: (down: boolean) => void;
  onSelect: () => void;
  onStart: () => void;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const stick = useRef<{ id: number; dir: PadDir | null } | null>(null);
  const jump = useRef<number | null>(null);
  const red = useRef<number | null>(null);
  const fire = (dir: PadDir, down: boolean) => {
    if (dir === "left") onLeft(down);
    else if (dir === "right") onRight(down);
    else if (dir === "up") onUp(down);
    else onDown(down);
  };
  const dirAt = (clientX: number, clientY: number): PadDir | null => {
    const box = pad.current?.getBoundingClientRect();
    if (!box || box.width < 1 || box.height < 1) return null;
    const dx = (clientX - box.left) / box.width - 0.5;
    const dy = (clientY - box.top) / box.height - 0.5;
    if (Math.abs(dx) < 0.16 && Math.abs(dy) < 0.16) return null;
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
    return dy < 0 ? "up" : "down";
  };
  const mark = (dir: PadDir | null) => {
    const node = pad.current;
    if (!node) return;
    for (const name of ["left", "right", "up", "down"] as const) {
      node.querySelector(`.gb-${name}`)?.toggleAttribute("data-held", name === dir);
    }
  };
  const releaseStick = () => {
    const held = stick.current;
    stick.current = null;
    if (held?.dir) fire(held.dir, false);
    mark(null);
  };
  const moveStick = (clientX: number, clientY: number) => {
    const held = stick.current;
    if (!held) return;
    const next = dirAt(clientX, clientY);
    if (next === held.dir) return;
    if (held.dir) fire(held.dir, false);
    held.dir = next;
    if (next) fire(next, true);
    mark(next);
  };
  const releaseJump = () => {
    if (jump.current === null) return;
    jump.current = null;
    onGreen(false);
  };
  return (
    <div className={`gb-controls${play ? " play" : ""}`} aria-label="Comandi Game Boy">
      <div
        ref={pad}
        className="gb-dpad"
        onPointerDown={(event) => {
          if (stick.current) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          stick.current = { id: event.pointerId, dir: null };
          moveStick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (stick.current?.id !== event.pointerId) return;
          event.preventDefault();
          moveStick(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (stick.current?.id !== event.pointerId) return;
          releaseStick();
        }}
        onPointerCancel={(event) => {
          if (stick.current?.id !== event.pointerId) return;
          releaseStick();
        }}
        onLostPointerCapture={(event) => {
          if (stick.current?.id !== event.pointerId) return;
          releaseStick();
        }}
      >
        <button type="button" className="gb-up" aria-label="Su" tabIndex={-1} />
        <button type="button" className="gb-left" aria-label="Sinistra" tabIndex={-1} />
        <span className="gb-mid" />
        <button type="button" className="gb-right" aria-label="Destra" tabIndex={-1} />
        <button type="button" className="gb-down" aria-label="Giù" tabIndex={-1} />
      </div>
      <div className="gb-sys">
        <button type="button" className="gb-select" aria-label="Select" onPointerDown={(event) => { event.preventDefault(); onSelect(); }} />
        <button type="button" className="gb-start" aria-label="Start" onPointerDown={(event) => { event.preventDefault(); onStart(); }} />
      </div>
      <div className="gb-ab">
        <button
          type="button"
          className="gb-b"
          aria-label={play ? "Tasto rosso" : "Chiudi il messaggio"}
          onPointerDown={(event) => {
            if (red.current !== null) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            red.current = event.pointerId;
            event.currentTarget.setAttribute("data-held", "true");
            onRed(true);
          }}
          onPointerUp={(event) => {
            if (red.current !== event.pointerId) return;
            red.current = null;
            event.currentTarget.removeAttribute("data-held");
            onRed(false);
          }}
          onPointerCancel={(event) => {
            if (red.current !== event.pointerId) return;
            red.current = null;
            event.currentTarget.removeAttribute("data-held");
            onRed(false);
          }}
          onLostPointerCapture={(event) => {
            if (red.current !== event.pointerId) return;
            red.current = null;
            event.currentTarget.removeAttribute("data-held");
            onRed(false);
          }}
        />
        <button
          type="button"
          className="gb-a"
          aria-label={play ? "Salta" : "Entra"}
          onPointerDown={(event) => {
            if (jump.current !== null) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            jump.current = event.pointerId;
            event.currentTarget.setAttribute("data-held", "true");
            onGreen(true);
          }}
          onPointerUp={(event) => {
            if (jump.current !== event.pointerId) return;
            event.currentTarget.removeAttribute("data-held");
            releaseJump();
          }}
          onPointerCancel={(event) => {
            if (jump.current !== event.pointerId) return;
            event.currentTarget.removeAttribute("data-held");
            releaseJump();
          }}
          onLostPointerCapture={(event) => {
            if (jump.current !== event.pointerId) return;
            event.currentTarget.removeAttribute("data-held");
            releaseJump();
          }}
        />
      </div>
    </div>
  );
}

function stepCursor(value: number, dir: -1 | 1) {
  const room = value === DAILY_ROOM_ID ? 1 : value;
  const world = worldOf(room);
  const level = levelOf(room);
  if (level >= 10 && dir > 0) return room;
  if (level <= 1 && dir < 0) return room;
  return roomId(world, level + dir);
}

function beep(_freq?: number, _dur?: number) {
  unlockAudio();
  sfx("ui");
}

const SCENES = [
  { sky: ["#8fd4ff", "#2f8a52"], ground: "#1a3d24", lip: "#d7ff9a" },
  { sky: ["#ffc078", "#6a3048"], ground: "#2a1810", lip: "#f0c27a" },
  { sky: ["#d4a8ff", "#3a1460"], ground: "#220c38", lip: "#e0b0ff" },
  { sky: ["#9ad0ff", "#102848"], ground: "#0c1c30", lip: "#7ad7ff" },
  { sky: ["#ffd27a", "#5a2c10"], ground: "#2a160c", lip: "#ffd27a" },
  { sky: ["#243868", "#050814"], ground: "#0a1020", lip: "#9ad0ff" },
  { sky: ["#8aead8", "#0c3c40"], ground: "#0a2828", lip: "#7dffd2" },
  { sky: ["#ffc09a", "#5a2840"], ground: "#2a1420", lip: "#ffd0a0" },
  { sky: ["#c8b4ff", "#241448"], ground: "#180c30", lip: "#d0b0ff" },
  { sky: ["#ff9adf", "#3a0c28"], ground: "#1c0818", lip: "#ff8ad8" },
  { sky: ["#b6f0d4", "#245848"], ground: "#143428", lip: "#d7ff9a" },
];

function wrapX(value: number, span: number) {
  return ((value % span) + span) % span;
}

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, ground: number, scale: number, sway: number, trunk: string, leafA: string, leafB: string) {
  const height = 92 * scale;
  const bark = ctx.createLinearGradient(x - 5 * scale, 0, x + 6 * scale, 0);
  bark.addColorStop(0, "#3a2410");
  bark.addColorStop(0.45, trunk);
  bark.addColorStop(1, "#2a180c");
  ctx.fillStyle = bark;
  ctx.beginPath();
  ctx.moveTo(x - 5 * scale, ground);
  ctx.quadraticCurveTo(x - 2 * scale, ground - height * 0.55, x - 1.5 * scale, ground - height);
  ctx.lineTo(x + 3.5 * scale, ground - height);
  ctx.quadraticCurveTo(x + 6 * scale, ground - height * 0.5, x + 6 * scale, ground);
  ctx.fill();
  ctx.strokeStyle = "#00000033";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 1 * scale, ground - 8 * scale);
  ctx.quadraticCurveTo(x + 2 * scale, ground - height * 0.45, x + 1 * scale, ground - height + 8 * scale);
  ctx.stroke();
  const top = ground - height;
  ctx.fillStyle = leafA;
  ctx.beginPath();
  ctx.ellipse(x + sway * 3, top + 12 * scale, 24 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2 + sway;
    const ring = i % 2 === 0 ? 16 : 22;
    drawLeaf(
      ctx,
      x + Math.cos(angle) * ring * scale,
      top + 12 * scale + Math.sin(angle) * ring * 0.7 * scale,
      13 * scale,
      7 * scale,
      angle,
      i % 3 === 0 ? leafB : leafA,
    );
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 + sway + 0.4;
    drawLeaf(
      ctx,
      x + Math.cos(angle) * 10 * scale,
      top + 8 * scale + Math.sin(angle) * 8 * scale,
      9 * scale,
      5 * scale,
      angle,
      leafB,
    );
  }
  drawLeaf(ctx, x + sway * 5, top - 2 * scale, 16 * scale, 10 * scale, sway, leafB);
  drawLeaf(ctx, x - 10 * scale, top + 18 * scale, 11 * scale, 5.5 * scale, -0.7, leafA);
  drawLeaf(ctx, x + 12 * scale, top + 16 * scale, 11 * scale, 5.5 * scale, 0.6, leafB);
}

function drawFern(ctx: CanvasRenderingContext2D, x: number, ground: number, scale: number, sway: number, color: string, tip: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(x + sway, ground - 22 * scale, x + sway * 1.4, ground - 40 * scale);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const y = ground - 8 * scale - i * 6 * scale;
    const reach = (10 - i) * scale;
    drawLeaf(ctx, x - reach * 0.7 + sway * 0.3, y, reach, 2.4 * scale, -0.7, i % 2 ? tip : color);
    drawLeaf(ctx, x + reach * 0.7 + sway * 0.3, y - 2, reach, 2.4 * scale, 0.7, i % 2 ? color : tip);
  }
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, ground: number, time: number, petal: string, heart: string) {
  const sway = Math.sin(time * 1.4 + x) * 2;
  ctx.strokeStyle = "#2f6b34";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(x + sway, ground - 10, x + sway, ground - 18);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + time * 0.2;
    drawLeaf(ctx, x + sway + Math.cos(angle) * 4, ground - 18 + Math.sin(angle) * 4, 3.4, 2.2, angle, petal);
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(x + sway, ground - 18, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawGrass(ctx: CanvasRenderingContext2D, camera: number, time: number, color: string, count: number, parallax: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (let i = 0; i < count; i += 1) {
    const x = wrapX(i * 15 - camera * parallax, WORLD.width + 24) - 10;
    const tall = 9 + (i % 6) * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, WORLD.ground + 2);
    ctx.quadraticCurveTo(x, WORLD.ground - tall * 0.55, x, WORLD.ground - tall);
    ctx.stroke();
  }
}

function drawHills(ctx: CanvasRenderingContext2D, camera: number, time: number, base: number, color: string, amp: number, parallax: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.ground);
  for (let x = 0; x <= WORLD.width; x += 10) {
    const y = base + Math.sin((x + camera * parallax) * 0.018) * amp + Math.sin(time * 0.3 + x * 0.01) * 2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(WORLD.width, WORLD.ground);
  ctx.fill();
}

type OrchardArt = {
  far: HTMLImageElement;
  ground: HTMLImageElement;
  tree: HTMLImageElement;
  fern: HTMLImageElement;
  bush: HTMLImageElement;
  daisies: HTMLImageElement;
  goldflowers: HTMLImageElement;
  grass: HTMLImageElement;
};

const orchardArt: Partial<OrchardArt> = {};
const roomArt: Record<number, { far: HTMLImageElement; ground: HTMLImageElement }> = {};
const worldArt: Record<number, { far: HTMLImageElement; ground: HTMLImageElement; prop?: HTMLImageElement }> = {};
const itemArt: {
  cube?: HTMLImageElement;
  heart?: HTMLImageElement;
  wings?: HTMLImageElement;
  fly?: HTMLImageElement;
  coin?: HTMLImageElement;
  door?: HTMLImageElement;
  beach?: HTMLImageElement;
} = {};
let flagArt: HTMLImageElement | null = null;

const WORLD_PROPS: Record<number, string> = {
  2: "/game/prop-beach.png",
  3: "/game/prop-crystal.png",
  4: "/game/prop-snow.png",
  5: "/game/prop-desert.png",
  7: "/game/prop-volcano.png",
  8: "/game/prop-cloud.png",
  9: "/game/prop-moon.png",
  10: "/game/prop-torch.png",
};

function loadImage(src: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  return image;
}

function loadOrchardArt() {
  const files: [keyof OrchardArt, string][] = [
    ["far", "/game/room1-far.jpg"],
    ["ground", "/game/room1-soil.png"],
    ["tree", "/game/tree.png"],
    ["fern", "/game/fern.png"],
    ["bush", "/game/bush.png"],
    ["daisies", "/game/daisies.png"],
    ["goldflowers", "/game/goldflowers.png"],
    ["grass", "/game/grass.png"],
  ];
  for (const [key, src] of files) {
    if (orchardArt[key]) continue;
    orchardArt[key] = loadImage(src);
  }
  for (let room = 1; room <= 10; room += 1) {
    if (roomArt[room]) continue;
    roomArt[room] = {
      far: loadImage(room === 1 ? "/game/room1-far.jpg" : `/game/room${room}-far.jpg`),
      ground: loadImage(room === 1 ? "/game/room1-soil.png" : `/game/room${room}-soil.jpg`),
    };
  }
  for (let world = 2; world <= 10; world += 1) {
    if (worldArt[world]) continue;
    const prop = WORLD_PROPS[world];
    worldArt[world] = {
      far: loadImage(`/game/world${world}-far.jpg`),
      ground: loadImage(`/game/world${world}-soil.jpg`),
      prop: prop ? loadImage(prop) : undefined,
    };
  }
  itemArt.cube ??= loadImage("/game/cube.png");
  itemArt.heart ??= loadImage("/game/heart.png");
  itemArt.wings ??= loadImage("/game/wings.png");
  itemArt.coin ??= loadImage("/game/coin.png");
  itemArt.door ??= loadImage("/game/castle-door.jpg");
  itemArt.beach ??= loadImage("/game/daily-beach.jpg");
  flagArt ??= loadImage("/game/flagpole.png");
  for (let world = 1; world <= 10; world += 1) {
    const map = new Image();
    map.decoding = "async";
    map.src = `/game/room-map-${world}.jpg`;
  }
  const overworld = new Image();
  overworld.decoding = "async";
  overworld.src = "/game/overworld.jpg";
}

function artReady(image: HTMLImageElement | undefined): image is HTMLImageElement {
  return Boolean(image && image.complete && image.naturalWidth > 0);
}

function overGap(gaps: readonly { x: number; w: number }[], camera: number, screenX: number, pad = 14) {
  if (gaps.length === 0) return false;
  const worldX = screenX + camera;
  for (const gap of gaps) {
    if (worldX > gap.x - pad && worldX < gap.x + gap.w + pad) return true;
  }
  return false;
}

function orchardReady() {
  return artReady(orchardArt.far) && artReady(orchardArt.ground) && artReady(orchardArt.tree) && artReady(orchardArt.fern) && artReady(orchardArt.grass);
}

function roomReady(room: number) {
  const art = roomArt[room];
  return Boolean(art && artReady(art.far) && artReady(art.ground));
}

function worldReady(world: number) {
  const art = worldArt[world];
  return Boolean(art && artReady(art.far) && artReady(art.ground));
}

function drawPlate(ctx: CanvasRenderingContext2D, image: HTMLImageElement, camera: number, parallax: number, y: number, height: number) {
  const width = height * (image.naturalWidth / image.naturalHeight);
  let x = -((camera * parallax) % width);
  if (x > 0) x -= width;
  let flip = Math.floor((camera * parallax) / width) % 2 !== 0;
  while (x < WORLD.width) {
    ctx.save();
    if (flip) {
      ctx.translate(x + width, y);
      ctx.scale(-1, 1);
      ctx.drawImage(image, 0, 0, width, height);
    } else {
      ctx.drawImage(image, x, y, width, height);
    }
    ctx.restore();
    x += width - 1;
    flip = !flip;
  }
}

function drawSprite(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, ground: number, height: number, sway: number) {
  const width = height * (image.naturalWidth / image.naturalHeight);
  ctx.save();
  ctx.translate(x, ground);
  ctx.rotate(sway);
  ctx.drawImage(image, -width / 2, -height, width, height);
  ctx.restore();
}

function drawPaintedOrchard(ctx: CanvasRenderingContext2D, camera: number, time: number, gaps: readonly { x: number; w: number }[] = []) {
  const far = orchardArt.far!;
  const ground = orchardArt.ground!;
  drawPlate(ctx, far, camera, 0.18, -12, WORLD.ground + 28);
  const shade = ctx.createLinearGradient(0, 0, 0, WORLD.ground);
  shade.addColorStop(0, "#fff4c422");
  shade.addColorStop(0.55, "#00000000");
  shade.addColorStop(1, "#14301855");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WORLD.width, WORLD.ground);

  if (artReady(orchardArt.bush)) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    for (let i = 0; i < 14; i += 1) {
      const x = i * 210 + 40 - camera;
      if (x < -80 || x > WORLD.width + 80) continue;
      drawSprite(ctx, orchardArt.bush, x, WORLD.ground - 28, 54, 0);
    }
    ctx.restore();
  }
  if (artReady(orchardArt.tree)) {
    for (let i = 0; i < 14; i += 1) {
      const x = i * 230 + 70 - camera;
      if (x < -80 || x > WORLD.width + 80 || overGap(gaps, camera, x, 28)) continue;
      drawSprite(ctx, orchardArt.tree, x, WORLD.ground + 4, 96 + (i % 2) * 8, 0);
    }
  }
  const floorH = WORLD.height - WORLD.ground + 10;
  drawPlate(ctx, ground, camera, 1, WORLD.ground - 16, floorH + 16);

  if (artReady(orchardArt.fern)) {
    for (let i = 0; i < 24; i += 1) {
      const x = i * 140 + 24 - camera;
      if (x < -50 || x > WORLD.width + 50 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, orchardArt.fern, x, WORLD.ground + 8, 40, 0);
    }
  }

  if (artReady(orchardArt.grass)) {
    for (let i = 0; i < 42; i += 1) {
      const x = i * 78 - camera;
      if (x < -40 || x > WORLD.width + 40 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, orchardArt.grass, x, WORLD.ground + 10, 22 + (i % 3) * 3, 0);
    }
  }
  if (artReady(orchardArt.daisies)) {
    for (let i = 0; i < 26; i += 1) {
      const x = i * 130 + 48 - camera;
      if (x < -40 || x > WORLD.width + 40 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, orchardArt.daisies, x, WORLD.ground + 8, 22, 0);
    }
  }
  if (artReady(orchardArt.goldflowers)) {
    for (let i = 0; i < 18; i += 1) {
      const x = i * 180 + 90 - camera;
      if (x < -40 || x > WORLD.width + 40 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, orchardArt.goldflowers, x, WORLD.ground + 8, 20, 0);
    }
  }

  for (let i = 0; i < 16; i += 1) {
    const x = wrapX(i * 37 + time * (8 + (i % 4)) - camera * 0.25, WORLD.width + 20) - 8;
    const y = 40 + ((i * 29) % 220) + Math.sin(time * 1.4 + i) * 10;
    ctx.fillStyle = i % 3 === 0 ? "#fff6c8cc" : "#ffffff88";
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 1.8 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const sun = ctx.createRadialGradient(292, 54, 8, 292, 54, 120);
  sun.addColorStop(0, "#fff1b055");
  sun.addColorStop(1, "#fff1b000");
  ctx.fillStyle = sun;
  ctx.fillRect(160, 0, 200, 180);
}

function drawPaintedRoom(ctx: CanvasRenderingContext2D, room: number, camera: number, time: number, gaps: readonly { x: number; w: number }[] = []) {
  if (room === 1 && orchardReady()) {
    drawPaintedOrchard(ctx, camera, time, gaps);
    return;
  }
  const art = roomArt[room] ?? roomArt[1];
  if (!art || !artReady(art.far) || !artReady(art.ground)) return;
  drawPlate(ctx, art.far, camera, 0.16, -10, WORLD.ground + 26);
  const shade = ctx.createLinearGradient(0, 0, 0, WORLD.ground);
  if (room === 6) {
    shade.addColorStop(0, "#10204033");
    shade.addColorStop(1, "#05081466");
  } else if (room === 3) {
    shade.addColorStop(0, "#e0b0ff22");
    shade.addColorStop(1, "#2a104055");
  } else if (room === 10) {
    shade.addColorStop(0, "#ffd27a22");
    shade.addColorStop(1, "#2a101855");
  } else {
    shade.addColorStop(0, "#fff4c418");
    shade.addColorStop(1, "#1a140c44");
  }
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WORLD.width, WORLD.ground);
  const floorH = WORLD.height - WORLD.ground + 10;
  drawPlate(ctx, art.ground, camera, 1, WORLD.ground - 16, floorH + 16);

  const motes = room === 6 ? 18 : room === 8 ? 10 : 12;
  for (let i = 0; i < motes; i += 1) {
    const drift = room === 8 ? time * (18 + (i % 4) * 6) : time * (6 + (i % 3));
    const x = wrapX(i * 41 + drift - camera * 0.22, WORLD.width + 20) - 8;
    const y = 36 + ((i * 31) % 210) + Math.sin(time * 1.2 + i) * 8;
    ctx.fillStyle = room === 6 ? "#f7ee00aa" : room === 3 ? "#e0b0ff99" : room === 7 ? "#d8fff288" : "#fff6c888";
    ctx.beginPath();
    ctx.arc(x, y, room === 6 ? 1.8 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlagpole(ctx: CanvasRenderingContext2D, state: RunState, time: number) {
  const x = poleX(state.length) - state.camera;
  if (x < -40 || x > WORLD.width + 40) return;
  if (artReady(flagArt ?? undefined)) {
    const height = POLE_H + 28;
    const width = height * (flagArt!.naturalWidth / flagArt!.naturalHeight);
    ctx.drawImage(flagArt!, x - width * 0.42, WORLD.ground - height, width, height);
  } else {
    ctx.fillStyle = "#c4a06a";
    ctx.fillRect(x - 4, WORLD.ground - POLE_H, 8, POLE_H);
    ctx.fillStyle = "#f0c27a";
    ctx.beginPath();
    ctx.arc(x, WORLD.ground - POLE_H - 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const drop = state.flagDrop;
  const flagY = WORLD.ground - POLE_H + 18 + drop * (POLE_H - 46);
  ctx.save();
  ctx.translate(x + 8, flagY);
  ctx.rotate(Math.sin(time * 3) * 0.08);
  ctx.fillStyle = "#3fbf62";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(18, 4, 22, 12);
  ctx.quadraticCurveTo(10, 16, 0, 14);
  ctx.fill();
  ctx.restore();
  if (state.bell) {
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(time * 10) * 0.25;
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, WORLD.ground - POLE_H - 6, 16 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWorldScene(ctx: CanvasRenderingContext2D, room: number, camera: number, time: number) {
  const world = worldOf(room);
  const level = levelOf(room);
  const skies: Record<number, [string, string, string]> = {
    2: ["#7ec8ff", "#f2d7a2", "#e2b56a"],
    3: ["#1a1428", "#2a2438", "#1a1612"],
    4: ["#d7ecff", "#f4fbff", "#d9e6f2"],
    5: ["#ffd27a", "#f0b45a", "#d4923a"],
    6: ["#8fd4a0", "#2f6b3c", "#1a3d24"],
    7: ["#5a2030", "#c44a28", "#3a1810"],
    8: ["#9ad8ff", "#e8f6ff", "#cfe8ff"],
    9: ["#0b1024", "#1a2448", "#2a2a38"],
    10: ["#3a2a58", "#6a4a78", "#2a2030"],
  };
  const grounds: Record<number, [string, string, string]> = {
    2: ["#f6e2a8", "#e2b56a", "#c49248"],
    3: ["#6a5a78", "#4a3a58", "#2a2438"],
    4: ["#ffffff", "#d9e6f2", "#b7c8d8"],
    5: ["#f0c878", "#d4923a", "#a86a28"],
    6: ["#3d7a48", "#1a3d24", "#102418"],
    7: ["#5a3020", "#3a1810", "#1a0c08"],
    8: ["#ffffff", "#d7ecff", "#b7d4ee"],
    9: ["#8a8a98", "#4a4a58", "#2a2a38"],
    10: ["#6a5a78", "#3a2a48", "#221828"],
  };
  const sky = skies[world] ?? skies[2];
  const ground = grounds[world] ?? grounds[2];
  const wash = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  wash.addColorStop(0, sky[0]);
  wash.addColorStop(0.62, sky[1]);
  wash.addColorStop(1, sky[2]);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  const drift = camera * 0.15;
  if (world === 2) {
    ctx.fillStyle = "#fff4c4";
    ctx.beginPath();
    ctx.arc(292, 52, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f8fbf";
    ctx.fillRect(0, 228, WORLD.width, 92);
    ctx.strokeStyle = "#d7f4ffaa";
    ctx.lineWidth = 3;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = 0; x <= WORLD.width; x += 12) {
        const y = 246 + row * 16 + Math.sin((x + camera * 0.4 + time * 18) * 0.04) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#f4e2b0";
    ctx.fillRect(0, 308, WORLD.width, 50);
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 96 - drift, WORLD.width + 90) - 20;
      ctx.fillStyle = "#8a5a28";
      ctx.fillRect(x + 18, 214, 7, 96);
      ctx.fillStyle = "#2f8a42";
      ctx.beginPath();
      ctx.ellipse(x + 8, 210, 20, 8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 34, 208, 22, 9, 0.45, 0, Math.PI * 2);
      ctx.ellipse(x + 22, 198, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (level >= 8) {
      ctx.fillStyle = "#f8f8f8";
      ctx.fillRect(286, 168, 16, 142);
      ctx.fillStyle = "#f000c8";
      ctx.fillRect(286, 168, 16, 18);
      ctx.fillStyle = "#f7ee00";
      ctx.beginPath();
      ctx.arc(294, 164, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world === 3) {
    ctx.fillStyle = "#2a2438";
    ctx.fillRect(0, 0, WORLD.width, WORLD.ground);
    ctx.fillStyle = "#120e18";
    ctx.fillRect(0, 0, WORLD.width, 70);
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 58 - drift, WORLD.width + 50) - 12;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 48 + (i % 3) * 18);
      ctx.lineTo(x + 44, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 8, WORLD.ground);
      ctx.lineTo(x + 26, 250 - (i % 3) * 16);
      ctx.lineTo(x + 46, WORLD.ground);
      ctx.fill();
    }
    for (let i = 0; i < 4; i += 1) {
      const x = wrapX(i * 92 - drift * 0.6, WORLD.width + 40);
      ctx.fillStyle = i % 2 ? "#7dffe0" : "#c58cff";
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(x, 168);
      ctx.lineTo(x + 8, 148);
      ctx.lineTo(x + 16, 168);
      ctx.lineTo(x + 8, 196);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (world === 4) {
    ctx.fillStyle = "#ffffffcc";
    for (let i = 0; i < 18; i += 1) {
      const x = wrapX(i * 28 + time * 16 - camera * 0.1, WORLD.width + 10);
      const y = 20 + ((i * 37 + time * 28) % 240);
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.fillStyle = "#eef6ff";
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 90 - drift, WORLD.width + 70) - 20;
      ctx.beginPath();
      ctx.moveTo(x, 290);
      ctx.lineTo(x + 42, 168 + (i % 2) * 18);
      ctx.lineTo(x + 86, 290);
      ctx.fill();
    }
    ctx.fillStyle = "#2f6b48";
    for (let i = 0; i < 4; i += 1) {
      const x = wrapX(i * 100 - drift * 1.2, WORLD.width + 50);
      ctx.beginPath();
      ctx.moveTo(x + 16, 250);
      ctx.lineTo(x + 28, 214);
      ctx.lineTo(x + 40, 250);
      ctx.fill();
    }
  } else if (world === 5) {
    ctx.fillStyle = "#fff1b0";
    ctx.beginPath();
    ctx.arc(286, 58, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0a24a";
    for (let i = 0; i < 4; i += 1) {
      const x = wrapX(i * 120 - drift * 0.6, WORLD.width + 90) - 30;
      ctx.beginPath();
      ctx.ellipse(x + 50, 292, 78, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2f8a42";
    for (let i = 0; i < 3; i += 1) {
      const x = wrapX(i * 130 - drift, WORLD.width + 40);
      ctx.fillRect(x + 16, 250, 8, 70);
      ctx.fillRect(x + 4, 268, 12, 6);
      ctx.fillRect(x + 24, 276, 12, 6);
    }
  } else if (world === 6) {
    ctx.fillStyle = "#1a4a28aa";
    ctx.fillRect(0, 0, WORLD.width, 90);
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 62 - drift, WORLD.width + 50) - 10;
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(x + 18, 188, 10, 170);
      ctx.fillStyle = i % 2 ? "#1f6b3c" : "#2f8a48";
      ctx.beginPath();
      ctx.arc(x + 23, 184, 28, 0, Math.PI * 2);
      ctx.arc(x + 8, 200, 18, 0, Math.PI * 2);
      ctx.arc(x + 38, 202, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world === 7) {
    ctx.fillStyle = "#2a1010";
    ctx.beginPath();
    ctx.moveTo(150 - drift * 0.2, 310);
    ctx.lineTo(230 - drift * 0.2, 118);
    ctx.lineTo(320 - drift * 0.2, 310);
    ctx.fill();
    ctx.fillStyle = "#ff6a2a";
    ctx.beginPath();
    ctx.moveTo(214 - drift * 0.2, 150);
    ctx.lineTo(230 - drift * 0.2, 118);
    ctx.lineTo(248 - drift * 0.2, 150);
    ctx.fill();
    ctx.fillStyle = "#ff8a3a88";
    ctx.fillRect(0, 300, WORLD.width, 18);
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 48 - time * 10, WORLD.width + 20);
      ctx.fillStyle = "#2a101088";
      ctx.beginPath();
      ctx.ellipse(x, 90 + (i % 3) * 16, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world === 8) {
    ctx.fillStyle = "#ffffffdd";
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 78 - drift - time * 6, WORLD.width + 60) - 10;
      const y = 70 + (i % 3) * 36;
      ctx.beginPath();
      ctx.ellipse(x + 30, y, 40, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 52, y - 6, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#ff8ad888";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(180, 210, 70, Math.PI, 0);
    ctx.stroke();
  } else if (world === 9) {
    ctx.fillStyle = "#f4f7ff";
    for (let i = 0; i < 16; i += 1) {
      ctx.fillRect((i * 47) % WORLD.width, 18 + (i * 29) % 140, 2, 2);
    }
    ctx.beginPath();
    ctx.arc(286, 54, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a6ad8";
    ctx.beginPath();
    ctx.arc(70, 62, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a3a48";
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 86 - drift, WORLD.width + 40) - 10;
      ctx.beginPath();
      ctx.ellipse(x + 24, 292, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "#2a2038";
    ctx.fillRect(28, 148, 78, 210);
    ctx.fillRect(248, 128, 72, 230);
    ctx.fillStyle = "#4a3a58";
    ctx.fillRect(118, 188, 120, 170);
    ctx.fillStyle = "#f0c27a";
    ctx.fillRect(52, 180, 16, 22);
    ctx.fillRect(274, 164, 16, 22);
    ctx.fillStyle = "#f000c8";
    ctx.fillRect(168, 148, 18, 40);
    ctx.fillStyle = "#1a1020";
    ctx.fillRect(154, 268, 48, 90);
  }
  const soil = ctx.createLinearGradient(0, WORLD.ground, 0, WORLD.height);
  soil.addColorStop(0, ground[0]);
  soil.addColorStop(0.08, ground[1]);
  soil.addColorStop(1, ground[2]);
  ctx.fillStyle = soil;
  ctx.fillRect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
  ctx.fillStyle = "#00000033";
  ctx.fillRect(0, WORLD.ground, WORLD.width, 6);
  for (let i = 0; i < 12; i += 1) {
    const x = wrapX(i * 34 - camera, WORLD.width + 16) - 4;
    ctx.fillStyle = world === 4 || world === 8 ? "#ffffff88" : "#00000022";
    ctx.beginPath();
    ctx.ellipse(x, WORLD.ground + 18 + (i % 3) * 10, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const WORLD_LOOK: Record<number, { top: string; bottom: string; propH: number; spacing: number; sway: number; glow: string }> = {
  2: { top: "#ffe7a033", bottom: "#1a4a5844", propH: 54, spacing: 172, sway: 0.045, glow: "#fff1b044" },
  3: { top: "#7dffe018", bottom: "#12081c66", propH: 46, spacing: 188, sway: 0, glow: "#c58cff33" },
  4: { top: "#e8f6ff22", bottom: "#8aa8c044", propH: 72, spacing: 196, sway: 0.02, glow: "#ffffff33" },
  5: { top: "#fff1b033", bottom: "#8a4a1844", propH: 44, spacing: 184, sway: 0.03, glow: "#ffe08a44" },
  6: { top: "#d7ff9a18", bottom: "#0c241866", propH: 38, spacing: 118, sway: 0.05, glow: "#fff6c822" },
  7: { top: "#ff8a3a22", bottom: "#2a080866", propH: 38, spacing: 168, sway: 0, glow: "#ff6a2a44" },
  8: { top: "#ffffff28", bottom: "#7eb8e044", propH: 36, spacing: 156, sway: 0.03, glow: "#ffffff44" },
  9: { top: "#d7e4ff18", bottom: "#10142866", propH: 30, spacing: 148, sway: 0, glow: "#c8d8ff33" },
  10: { top: "#ffd27a22", bottom: "#1a102866", propH: 68, spacing: 206, sway: 0, glow: "#ffb24a44" },
};

function drawWorldParticles(ctx: CanvasRenderingContext2D, world: number, camera: number, time: number, level: number) {
  const count = 18 + level * 2;
  if (world === 2) {
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 23 + time * (16 + (i % 5)) - camera * 0.22, WORLD.width + 18) - 6;
      const y = 248 + ((i * 17) % 78) + Math.sin(time * 2.4 + i) * 9;
      ctx.fillStyle = i % 3 === 0 ? "#ffffffdd" : "#d7f4ffaa";
      ctx.beginPath();
      ctx.ellipse(x, y, 2.1 + (i % 3) * 0.5, 1.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 10; i += 1) {
      const x = wrapX(i * 38 + time * 20 - camera * 0.3, WORLD.width + 20) - 8;
      const y = WORLD.ground - 8 + Math.sin(time * 3 + i) * 3;
      ctx.fillStyle = "#ffffff88";
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (world === 3) {
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 27 + Math.sin(time * 0.7 + i) * 18 - camera * 0.18, WORLD.width + 20) - 8;
      const y = 42 + ((i * 27) % 250) + Math.sin(time * 1.1 + i) * 12;
      const pulse = 0.45 + Math.abs(Math.sin(time * 2.4 + i)) * 0.5;
      ctx.fillStyle = i % 2 ? `rgba(125, 255, 224, ${pulse})` : `rgba(197, 140, 255, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 58 + 20 - camera * 0.12, WORLD.width + 12);
      const y = ((time * 46 + i * 37) % (WORLD.ground - 20));
      ctx.fillStyle = "#9ad8ff88";
      ctx.fillRect(x, y, 1.4, 7);
    }
    return;
  }
  if (world === 4) {
    for (let i = 0; i < count + 8; i += 1) {
      const x = wrapX(i * 23 + time * (10 + (i % 4) * 4) - camera * 0.15, WORLD.width + 14) - 4;
      const y = ((i * 41 + time * (28 + (i % 5) * 6)) % (WORLD.ground + 20));
      ctx.fillStyle = i % 4 === 0 ? "#ffffffee" : "#e8f4ffcc";
      ctx.beginPath();
      ctx.arc(x, y, i % 5 === 0 ? 2.4 : 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (world === 5) {
    for (let i = 0; i < count + 6; i += 1) {
      const x = wrapX(i * 21 + time * (42 + (i % 4) * 10) - camera * 0.28, WORLD.width + 18) - 6;
      const y = 150 + ((i * 19) % 180) + Math.sin(time * 3.2 + i) * 7;
      ctx.fillStyle = i % 2 ? "#f0c878cc" : "#ffe0a0aa";
      ctx.beginPath();
      ctx.ellipse(x, y, 2.6, 1.1, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (world === 6) {
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 33 + time * (7 + (i % 3)) - camera * 0.22, WORLD.width + 18) - 6;
      const y = 40 + ((i * 29) % 230) + Math.sin(time * 1.3 + i) * 10;
      const glow = 0.25 + Math.abs(Math.sin(time * 3.2 + i * 0.7)) * 0.7;
      ctx.fillStyle = i % 3 === 0 ? `rgba(247, 238, 0, ${glow})` : `rgba(215, 255, 154, ${0.35 + glow * 0.4})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 4 === 0 ? 1.9 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 46 + time * 12 - camera * 0.3, WORLD.width + 20) - 8;
      const y = ((i * 53 + time * 22) % (WORLD.ground - 10));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 1.4 + i);
      ctx.fillStyle = i % 2 ? "#c9843acc" : "#6d8f22cc";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  if (world === 7) {
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 28 + Math.sin(time * 1.6 + i) * 10 - camera * 0.2, WORLD.width + 16) - 6;
      const y = WORLD.ground - ((i * 23 + time * (36 + (i % 4) * 8)) % (WORLD.ground - 30));
      const flicker = 0.55 + Math.abs(Math.sin(time * 8 + i)) * 0.45;
      ctx.fillStyle = i % 3 === 0 ? `rgba(255, 244, 176, ${flicker})` : `rgba(255, 138, 48, ${flicker})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 10; i += 1) {
      const x = wrapX(i * 37 + time * 8 - camera * 0.1, WORLD.width + 12);
      const y = ((i * 31 + time * 16) % 220);
      ctx.fillStyle = "#2a101088";
      ctx.beginPath();
      ctx.ellipse(x, y, 2.4, 1.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (world === 8) {
    const cloud = worldArt[8]?.prop;
    if (artReady(cloud)) {
      for (let i = 0; i < 6; i += 1) {
        const x = wrapX(i * 84 + time * 11 - camera * 0.14, WORLD.width + 100) - 36;
        const y = 42 + (i % 3) * 34 + Math.sin(time * 0.7 + i) * 5;
        const height = 26 + (i % 3) * 7;
        const width = height * (cloud.naturalWidth / cloud.naturalHeight);
        const crop = Math.round(cloud.naturalHeight * 0.28);
        ctx.save();
        ctx.globalAlpha = 0.7;
        ctx.drawImage(cloud, 0, crop, cloud.naturalWidth, cloud.naturalHeight - crop, x, y, width, height * 0.72);
        ctx.restore();
      }
    }
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 31 + time * 6 - camera * 0.2, WORLD.width + 16) - 6;
      const y = 36 + ((i * 27) % 220) + Math.sin(time * 1.1 + i) * 8;
      ctx.fillStyle = i % 2 ? "#ffffffaa" : "#d7ecff99";
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (world === 9) {
    for (let i = 0; i < 18; i += 1) {
      const twinkle = 0.25 + Math.abs(Math.sin(time * 1.6 + i)) * 0.7;
      ctx.fillStyle = `rgba(244, 247, 255, ${twinkle})`;
      ctx.fillRect((i * 47) % WORLD.width, 14 + (i * 29) % 120, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
    for (let i = 0; i < count; i += 1) {
      const x = wrapX(i * 29 + time * (4 + (i % 3)) - camera * 0.16, WORLD.width + 16) - 6;
      const y = 50 + ((i * 33) % 240) + Math.sin(time * 0.7 + i) * 14;
      ctx.fillStyle = i % 3 === 0 ? "#d7e4ffcc" : "#ffffff88";
      ctx.beginPath();
      ctx.arc(x, y, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  for (let i = 0; i < count; i += 1) {
    const x = wrapX(i * 34 + Math.sin(time * 2 + i) * 8 - camera * 0.18, WORLD.width + 16) - 6;
    const y = WORLD.ground - 20 - ((i * 21 + time * (28 + (i % 3) * 6)) % 180);
    const flicker = 0.5 + Math.abs(Math.sin(time * 9 + i)) * 0.5;
    ctx.fillStyle = i % 2 ? `rgba(255, 210, 122, ${flicker})` : `rgba(255, 138, 48, ${flicker})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 3 === 0 ? 2.4 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 8; i += 1) {
    const x = wrapX(i * 43 + time * 5 - camera * 0.14, WORLD.width + 14);
    const y = 40 + ((i * 37) % 200) + Math.sin(time * 1.2 + i) * 8;
    ctx.fillStyle = "#c8a0ff88";
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPaintedWorld(ctx: CanvasRenderingContext2D, room: number, camera: number, time: number, gaps: readonly { x: number; w: number }[] = []) {
  const world = worldOf(room);
  const level = levelOf(room);
  const art = worldArt[world];
  const look = WORLD_LOOK[world] ?? WORLD_LOOK[2];
  if (!art || !artReady(art.far) || !artReady(art.ground)) {
    drawWorldScene(ctx, room, camera, time);
    return;
  }
  const shift = camera + level * 64;
  drawPlate(ctx, art.far, shift, 0.18, -12, WORLD.ground + 28);
  const shade = ctx.createLinearGradient(0, 0, 0, WORLD.ground);
  shade.addColorStop(0, look.top);
  shade.addColorStop(0.55, "#00000000");
  shade.addColorStop(1, look.bottom);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WORLD.width, WORLD.ground);

  const prop = world === 6 ? (artReady(orchardArt.fern) ? orchardArt.fern : undefined) : art.prop;
  if (artReady(prop)) {
    const count = Math.ceil((WORLD.width + 160) / look.spacing) + 4;
    for (let i = 0; i < count; i += 1) {
      const x = i * look.spacing + (level % 3) * 18 - camera;
      if (x < -90 || x > WORLD.width + 90 || overGap(gaps, camera, x, 22)) continue;
      const height = look.propH + (i % 2) * 6;
      const sway = look.sway ? Math.sin(time * 1.3 + i) * look.sway : 0;
      drawSprite(ctx, prop, x, WORLD.ground + 4, height, sway);
    }
  }
  if (world === 6 && artReady(orchardArt.bush)) {
    ctx.save();
    ctx.globalAlpha = 0.78;
    for (let i = 0; i < 10; i += 1) {
      const x = i * 190 + 50 - camera;
      if (x < -80 || x > WORLD.width + 80 || overGap(gaps, camera, x, 24)) continue;
      drawSprite(ctx, orchardArt.bush, x, WORLD.ground - 18, 48, 0);
    }
    ctx.restore();
  }

  const floorH = WORLD.height - WORLD.ground + 10;
  drawPlate(ctx, art.ground, camera, 1, WORLD.ground - 16, floorH + 16);

  if (world === 6 && artReady(orchardArt.grass)) {
    for (let i = 0; i < 28; i += 1) {
      const x = i * 86 - camera;
      if (x < -40 || x > WORLD.width + 40 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, orchardArt.grass, x, WORLD.ground + 10, 20 + (i % 3) * 3, Math.sin(time * 1.6 + i) * 0.04);
    }
  } else if (artReady(prop) && world !== 10) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    for (let i = 0; i < 8; i += 1) {
      const x = i * (look.spacing * 0.72) + 36 - camera;
      if (x < -60 || x > WORLD.width + 60 || overGap(gaps, camera, x)) continue;
      drawSprite(ctx, prop, x, WORLD.ground + 10, look.propH * 0.42, look.sway ? Math.sin(time * 1.5 + i) * look.sway : 0);
    }
    ctx.restore();
  }

  drawWorldParticles(ctx, world, camera, time, level);

  const glowX = world === 5 || world === 2 ? 286 : world === 9 ? 250 : 300;
  const glow = ctx.createRadialGradient(glowX, 52, 8, glowX, 52, 120);
  glow.addColorStop(0, look.glow);
  glow.addColorStop(1, "#00000000");
  ctx.fillStyle = glow;
  ctx.fillRect(glowX - 130, 0, 220, 180);
}

function drawDailyBeach(ctx: CanvasRenderingContext2D, camera: number, time: number) {
  const beach = itemArt.beach;
  if (artReady(beach)) {
    const shift = (camera * 0.12) % 60;
    ctx.drawImage(beach, -shift, 0, WORLD.width + 70, WORLD.ground - 8);
  } else {
    ctx.fillStyle = "#8fd0ef";
    ctx.fillRect(0, 0, WORLD.width, WORLD.ground);
  }
  const sand = ctx.createLinearGradient(0, WORLD.ground - 28, 0, WORLD.height);
  sand.addColorStop(0, "#f3d7a0");
  sand.addColorStop(0.45, "#e2b56a");
  sand.addColorStop(1, "#c4924e");
  ctx.fillStyle = sand;
  ctx.fillRect(0, WORLD.ground - 10, WORLD.width, WORLD.height - WORLD.ground + 10);
  ctx.fillStyle = "#fff4d2";
  ctx.fillRect(0, WORLD.ground - 10, WORLD.width, 3);

  const waterLeft = WATER_START - camera;
  const waterRight = WATER_END - camera;
  const left = Math.max(-8, waterLeft);
  const right = Math.min(WORLD.width + 8, waterRight);
  if (right > left) {
    const water = ctx.createLinearGradient(0, WATER_SURFACE, 0, WORLD.ground + 8);
    water.addColorStop(0, "#8eecffcc");
    water.addColorStop(0.35, "#2aa7d4d8");
    water.addColorStop(1, "#0d5f86ee");
    ctx.fillStyle = water;
    ctx.fillRect(left, WATER_SURFACE, right - left, WORLD.ground - WATER_SURFACE + 4);
    ctx.strokeStyle = "#f4feff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = left; x <= right; x += 7) {
      const y = WATER_SURFACE + Math.sin(time * 3.2 + (x + camera) * 0.045) * 3.2;
      if (x === left) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffffff55";
    for (let i = 0; i < 7; i += 1) {
      const bx = left + ((time * 28 + i * 46 + camera * 0.2) % Math.max(40, right - left));
      const by = WATER_SURFACE + 28 + ((i * 17) % 70);
      ctx.beginPath();
      ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBackdrop(ctx: CanvasRenderingContext2D, room: number, camera: number, time: number, gaps: readonly { x: number; w: number }[] = []) {
  if (room === DAILY_ROOM_ID) {
    drawDailyBeach(ctx, camera, time);
    return;
  }
  if (room > 10 && room !== DAILY_ROOM_ID) {
    const world = worldOf(room);
    if (worldReady(world)) drawPaintedWorld(ctx, room, camera, time, gaps);
    else drawWorldScene(ctx, room, camera, time);
    return;
  }
  const painted = room === DAILY_ROOM_ID ? 1 : room;
  if ((painted === 1 && orchardReady()) || roomReady(painted)) {
    drawPaintedRoom(ctx, painted, camera, time, gaps);
    return;
  }
  const scene = SCENES[Math.max(0, Math.min(SCENES.length - 1, room - 1))];
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, scene.sky[0]);
  sky.addColorStop(0.55, scene.sky[1]);
  sky.addColorStop(1, scene.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  const sunX = room === 6 ? 286 : 292 - camera * 0.03;
  const sunY = room === 6 ? 52 : 58;
  const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 78);
  glow.addColorStop(0, room === 6 ? "#f4f7ffcc" : "#fff6c8cc");
  glow.addColorStop(1, "#fff6c800");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 80, sunY - 80, 160, 160);
  ctx.fillStyle = room === 6 ? "#f4f7ff" : "#fff4c4";
  ctx.beginPath();
  ctx.arc(sunX, sunY, room === 6 ? 16 : 22, 0, Math.PI * 2);
  ctx.fill();
  if (room === 6) {
    ctx.fillStyle = scene.sky[1];
    ctx.beginPath();
    ctx.arc(sunX + 7, sunY - 3, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#fff6c8";
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX - 90 + i * 28, WORLD.ground);
      ctx.lineTo(sunX - 70 + i * 28, WORLD.ground);
      ctx.fill();
    }
    ctx.restore();
  }

  for (let i = 0; i < 5; i += 1) {
    const x = wrapX(i * 86 - camera * 0.12 - time * 7, WORLD.width + 90) - 30;
    const y = 42 + (i % 3) * 16 + Math.sin(time * 0.5 + i) * 3;
    ctx.fillStyle = room === 6 ? "#ffffff22" : "#ffffff66";
    ctx.beginPath();
    ctx.ellipse(x, y, 28, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 16, y - 4, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const hillFar = room === 6 ? "#16324a" : room === 3 ? "#6a3a88" : room === 10 ? "#7a2858" : room === 2 || room === 8 ? "#c47848" : room === 4 ? "#3a6a88" : "#3f8f58";
  const hillMid = room === 6 ? "#102438" : room === 3 ? "#4a2468" : room === 10 ? "#5a1840" : room === 2 || room === 8 ? "#8a4a30" : room === 4 ? "#245868" : "#2c7346";
  const hillNear = room === 6 ? "#0c1c28" : room === 3 ? "#2e1448" : room === 10 ? "#3a1028" : room === 2 || room === 8 ? "#5a2c20" : room === 4 ? "#163848" : "#1f5a36";
  drawHills(ctx, camera, time, 214, hillFar, 18, 0.18);
  drawHills(ctx, camera, time, 248, hillMid, 14, 0.32);
  drawHills(ctx, camera, time, 286, hillNear, 10, 0.48);

  const plant = room === 6 ? "#1d4a38" : room === 3 ? "#6d3aa8" : room === 9 ? "#5a38a8" : room === 10 ? "#8a2458" : room === 7 ? "#1a7a68" : "#1f6b3c";
  const plantLight = room === 6 ? "#3d7a58" : room === 3 ? "#c58cff" : room === 9 ? "#d0b0ff" : room === 10 ? "#ff8ad8" : room === 7 ? "#7dffd2" : "#7dcea0";
  for (let i = 0; i < 4; i += 1) {
    const x = wrapX(i * 108 - camera * 0.28, WORLD.width + 120) - 36;
    drawTree(ctx, x, WORLD.ground - 18, 0.52 + (i % 2) * 0.08, Math.sin(time * 0.6 + i) * 0.05, "#4a3018", hillNear, plant);
  }

  if (room === 2) {
    ctx.strokeStyle = "#f0c27a66";
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let x = 0; x <= WORLD.width; x += 16) {
      const y = 268 + Math.sin((x + camera * 0.4 + time * 12) * 0.02) * 10;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#8a4a28";
    for (let i = 0; i < 7; i += 1) {
      const x = wrapX(i * 64 - camera * 0.5, WORLD.width + 50) - 16;
      ctx.beginPath();
      ctx.ellipse(x, WORLD.ground - 8, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c4a070";
      ctx.beginPath();
      ctx.ellipse(x - 2, WORLD.ground - 10, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a4a28";
    }
  } else if (room === 3) {
    ctx.strokeStyle = "#ffffff44";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const x = wrapX(i * 78 - camera * 0.15 - time * 6, WORLD.width + 80) - 20;
      ctx.strokeRect(x, 24, 54, 168);
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x + 27, 8);
      ctx.lineTo(x + 54, 24);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 52 - camera * 0.4, WORLD.width + 60) - 10;
      const drop = 48 + Math.sin(time * 1.4 + i) * 12;
      ctx.strokeStyle = "#8a46c8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.quadraticCurveTo(x + 6, 28 + drop * 0.5, x + Math.sin(time + i) * 4, 28 + drop);
      ctx.stroke();
      drawLeaf(ctx, x + 2, 28 + drop, 9, 5, 0.4, "#c58cff");
      drawLeaf(ctx, x - 4, 36 + drop * 0.45, 8, 4, -0.6, "#8a46c8");
    }
  } else if (room === 4) {
    ctx.strokeStyle = "#9ad0ff88";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      const base = wrapX(i * 120 - camera * 0.3, WORLD.width + 120) - 40;
      ctx.moveTo(base, 90);
      ctx.quadraticCurveTo(base + 50, 150 + Math.sin(time + i) * 8, base + 110, 90);
      ctx.stroke();
    }
    for (let band = 0; band < 4; band += 1) {
      ctx.fillStyle = band % 2 ? "#1a6a88" : "#2a88a8";
      ctx.beginPath();
      ctx.moveTo(0, WORLD.ground);
      for (let x = 0; x <= WORLD.width; x += 10) {
        const y = WORLD.ground - 22 - band * 14 + Math.sin((x + time * (28 + band * 10) + camera * 0.2) * 0.05) * 6;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(WORLD.width, WORLD.ground);
      ctx.fill();
    }
    ctx.fillStyle = "#d9f4ff88";
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 48 - camera * 0.35 + time * 18, WORLD.width + 40) - 8;
      ctx.fillRect(x, WORLD.ground - 36 - (i % 3) * 8, 16, 2);
    }
  } else if (room === 5) {
    const gate = ctx.createRadialGradient(180, 80, 10, 180, 90, 120);
    gate.addColorStop(0, "#ffe08a88");
    gate.addColorStop(1, "#ffe08a00");
    ctx.fillStyle = gate;
    ctx.fillRect(0, 0, WORLD.width, 220);
    for (let i = 0; i < 5; i += 1) {
      const x = wrapX(i * 92 - camera * 0.28, WORLD.width + 90) - 20;
      const pillar = ctx.createLinearGradient(x, 0, x + 22, 0);
      pillar.addColorStop(0, "#6a3810");
      pillar.addColorStop(0.45, "#c4843a");
      pillar.addColorStop(1, "#5a2c10");
      ctx.fillStyle = pillar;
      ctx.fillRect(x, WORLD.ground - 128, 22, 128);
      ctx.fillStyle = "#e0b15a";
      ctx.fillRect(x - 6, WORLD.ground - 140, 34, 14);
      drawLeaf(ctx, x + 4, WORLD.ground - 70, 8, 4, -0.5, "#3d8a48");
      drawLeaf(ctx, x + 18, WORLD.ground - 48, 8, 4, 0.6, "#7dcea0");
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
    for (let i = 0; i < 22; i += 1) {
      const x = wrapX(i * 31 - camera * 0.08, WORLD.width);
      const y = 18 + ((i * 19) % 120);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.sin(time * 2 + i) * 0.25})`;
      ctx.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 9; i += 1) {
      const x = wrapX(i * 46 - camera * 0.4 + Math.sin(time + i) * 20, WORLD.width + 40) - 10;
      const y = 150 + Math.sin(time * 1.3 + i) * 28;
      const fire = ctx.createRadialGradient(x, y, 0, x, y, 8);
      fire.addColorStop(0, "#fff6b0");
      fire.addColorStop(1, "#f7ee0000");
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 7) {
    for (let band = 0; band < 5; band += 1) {
      ctx.strokeStyle = band % 2 ? "#7dffd266" : "#d8fff288";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= WORLD.width; x += 10) {
        const y = 168 + band * 26 + Math.sin((x + time * (36 + band * 8) - camera * 0.25) * 0.04) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 10; i += 1) {
      const x = wrapX(i * 40 - camera * 0.45, WORLD.width + 40) - 8;
      const sway = Math.sin(time * 1.5 + i) * 8;
      ctx.strokeStyle = "#1a7a78";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, WORLD.ground);
      ctx.quadraticCurveTo(x + sway, WORLD.ground - 36, x + sway * 0.4, WORLD.ground - 68);
      ctx.stroke();
      drawLeaf(ctx, x + sway * 0.4, WORLD.ground - 70, 7, 3, -0.4, "#7dffd2");
    }
  } else if (room === 8) {
    ctx.fillStyle = "#a84858";
    ctx.beginPath();
    ctx.moveTo(0, WORLD.ground);
    for (let x = 0; x <= WORLD.width; x += 16) {
      ctx.lineTo(x, WORLD.ground - 78 - Math.sin((x + camera * 0.2 + time * 6) * 0.015) * 22);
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
    for (let i = 0; i < 8; i += 1) {
      const x = wrapX(i * 50 - camera * 0.55 + time * 14, WORLD.width + 40) - 10;
      const y = wrapX(time * 28 + i * 36, WORLD.ground - 40);
      drawLeaf(ctx, x, y, 6, 3, time + i, "#f0c27acc");
    }
  } else if (room === 10) {
    const castle = ctx.createRadialGradient(180, 70, 8, 180, 80, 140);
    castle.addColorStop(0, "#ff8ad888");
    castle.addColorStop(1, "#ff8ad800");
    ctx.fillStyle = castle;
    ctx.fillRect(0, 0, WORLD.width, 240);
    for (let i = 0; i < 4; i += 1) {
      const x = wrapX(i * 110 - camera * 0.22, WORLD.width + 110) - 30;
      const wall = ctx.createLinearGradient(x, 0, x + 42, 0);
      wall.addColorStop(0, "#6a1848");
      wall.addColorStop(0.5, "#c44888");
      wall.addColorStop(1, "#5a1038");
      ctx.fillStyle = wall;
      ctx.fillRect(x, WORLD.ground - 136, 42, 136);
      ctx.fillRect(x - 8, WORLD.ground - 154, 58, 18);
      ctx.fillRect(x + 4, WORLD.ground - 170, 10, 16);
      ctx.fillRect(x + 28, WORLD.ground - 170, 10, 16);
      ctx.fillStyle = "#7ad7ff";
      ctx.fillRect(x + 8, WORLD.ground - 108, 8, 12);
      ctx.fillRect(x + 26, WORLD.ground - 108, 8, 12);
      drawLeaf(ctx, x + 10, WORLD.ground - 40, 10, 5, -0.4, "#ff8ad8");
      drawLeaf(ctx, x + 30, WORLD.ground - 62, 9, 4, 0.5, "#8a2458");
    }
    for (let i = 0; i < 10; i += 1) {
      const x = wrapX(i * 42 - camera * 0.5 + Math.sin(time + i) * 12, WORLD.width + 30) - 8;
      const y = wrapX(time * 22 + i * 28, WORLD.ground - 30);
      drawLeaf(ctx, x, y, 5, 3, time + i, "#ffb0e0aa");
    }
  }

  const haze = ctx.createLinearGradient(0, WORLD.ground - 90, 0, WORLD.ground - 8);
  haze.addColorStop(0, "#ffffff00");
  haze.addColorStop(1, room === 6 ? "#9ad0ff28" : "#fff6c844");
  ctx.fillStyle = haze;
  ctx.fillRect(0, WORLD.ground - 90, WORLD.width, 82);

  for (let i = 0; i < 5; i += 1) {
    const x = wrapX(i * 92 - camera, WORLD.width + 110) - 30;
    drawTree(ctx, x, WORLD.ground - 2, 0.78 + (i % 3) * 0.12, 0, "#4a3018", plant, plantLight);
  }

  const soil = ctx.createLinearGradient(0, WORLD.ground, 0, WORLD.height);
  soil.addColorStop(0, scene.lip);
  soil.addColorStop(0.05, scene.ground);
  soil.addColorStop(1, "#06140c");
  ctx.fillStyle = soil;
  ctx.fillRect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
  ctx.fillStyle = "#00000033";
  for (let i = 0; i < 16; i += 1) {
    const x = wrapX(i * 28 - camera, WORLD.width + 20) - 6;
    ctx.beginPath();
    ctx.ellipse(x, WORLD.ground + 16 + (i % 3) * 10, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = plant;
  ctx.fillRect(0, WORLD.ground, WORLD.width, 5);
  drawGrass(ctx, camera, time, plantLight, 28, 1);
  drawGrass(ctx, camera + 8, time + 1, plant, 18, 1);
  for (let i = 0; i < 5; i += 1) {
    const x = wrapX(i * 78 + 24 - camera, WORLD.width + 80) - 16;
    drawFern(ctx, x, WORLD.ground + 2, 0.9 + (i % 3) * 0.12, 0, plant, plantLight);
  }
  for (let i = 0; i < 6; i += 1) {
    const x = wrapX(i * 64 + 12 - camera, WORLD.width + 50) - 8;
    drawFlower(ctx, x, WORLD.ground + 1, 0, i % 2 ? "#f7ee00" : "#fff4c4", "#ffe08a");
  }
  ctx.fillStyle = "#c4a07055";
  for (let i = 0; i < 12; i += 1) {
    const x = wrapX(i * 34 - camera, WORLD.width + 16) - 4;
    ctx.beginPath();
    ctx.ellipse(x, WORLD.ground + 22 + (i % 4) * 12, 3.4, 1.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#3a241488";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i += 1) {
    const x = wrapX(i * 52 - camera, WORLD.width + 20) - 6;
    ctx.beginPath();
    ctx.moveTo(x, WORLD.ground + 6);
    ctx.quadraticCurveTo(x + 8, WORLD.ground + 24, x - 2, WORLD.ground + 46);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a3d2466";
  for (let i = 0; i < 10; i += 1) {
    const x = wrapX(i * 40 - camera, WORLD.width + 18) - 4;
    ctx.beginPath();
    ctx.ellipse(x, WORLD.ground + 58 + (i % 3) * 8, 7, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#8a6a4055";
  for (let i = 0; i < 9; i += 1) {
    const x = wrapX(i * 46 + 10 - camera, WORLD.width + 16) - 4;
    ctx.beginPath();
    ctx.ellipse(x, WORLD.height - 14 - (i % 2) * 8, 4.2, 1.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWings(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, face: number, steady = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face < 0 ? -1 : 1, 1);
  if (artReady(itemArt.wings)) {
    const flap = steady ? 0 : Math.sin(time * 10);
    const height = 52;
    const width = height * (itemArt.wings.naturalWidth / itemArt.wings.naturalHeight);
    ctx.rotate(flap * 0.08);
    ctx.scale(1, 1 + flap * 0.08);
    ctx.drawImage(itemArt.wings, -width / 2, -height * 0.46, width, height);
    ctx.restore();
    return;
  }
  const flap = steady ? 0 : Math.sin(time * 9) > 0 ? 0 : 1;
  const wing = [
    [0, 1], [1, 0], [2, 0], [3, 0], [4, 1], [5, 1],
    [0, 2], [1, 1], [2, 1], [3, 1], [4, 2], [5, 2], [6, 2],
    [1, 2], [2, 2], [3, 2], [4, 3], [5, 3], [6, 3],
    [2, 3], [3, 3], [4, 4], [5, 4],
    [3, 4], [4, 5],
  ];
  const pixel = 4;
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#1a3a28";
    for (const [px, py] of wing) {
      ctx.fillRect(side * (12 + px * pixel) - 1, (py + flap) * pixel - 10, pixel + 2, pixel + 2);
    }
    ctx.fillStyle = "#ffffff";
    for (const [px, py] of wing) {
      ctx.fillRect(side * (12 + px * pixel), (py + flap) * pixel - 9, pixel, pixel);
    }
  }
  ctx.restore();
}

function drawPixelFish(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, time: number, kind: number) {
  const colors = ["#f2d24a", "#ff7a4a", "#4ec4ff", "#7dffb3", "#ff8ad4", "#ffe08a"];
  const body = colors[kind % colors.length];
  const flap = Math.sin(time * 8 + x) > 0 ? 1 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir < 0 ? -1 : 1, 1);
  ctx.fillStyle = "#083044";
  ctx.fillRect(-16, -6, 28, 14);
  ctx.fillStyle = body;
  ctx.fillRect(-14, -4, 24, 10);
  ctx.fillRect(8, -7 - flap, 8, 6);
  ctx.fillRect(8, 3 + flap, 8, 6);
  ctx.fillStyle = "#fffef4";
  ctx.fillRect(4, -2, 4, 4);
  ctx.fillStyle = "#1a1020";
  ctx.fillRect(6, -1, 2, 2);
  ctx.fillStyle = "#ffffffaa";
  ctx.fillRect(-8, -2, 6, 2);
  ctx.restore();
}

type PitKind = "earth" | "sand" | "shore" | "water" | "crystal" | "snow" | "lava" | "cloud" | "moon" | "stone" | "night" | "wood" | "forest";

function pitKind(room: number): PitKind {
  if (room <= 10) {
    if (room === 4) return "wood";
    if (room === 7) return "water";
    if (room === 3) return "crystal";
    if (room === 6) return "night";
    if (room === 10) return "stone";
    return "earth";
  }
  const world = worldOf(room);
  if (world === 2) return "shore";
  if (world === 5) return "sand";
  if (world === 3) return "crystal";
  if (world === 4) return "snow";
  if (world === 6) return "forest";
  if (world === 7) return "lava";
  if (world === 8) return "cloud";
  if (world === 9) return "moon";
  if (world === 10) return "stone";
  return "earth";
}

function pitFloor(kind: PitKind): [string, string, string] {
  if (kind === "sand") return ["#c4924e", "#8a5428", "#3e2410"];
  if (kind === "shore") return ["#c4a066", "#7a542c", "#3a2410"];
  if (kind === "water" || kind === "wood") return ["#2a7898", "#0e4868", "#041820"];
  if (kind === "crystal") return ["#2a2048", "#140e28", "#06040e"];
  if (kind === "snow") return ["#8eb4cc", "#4a7494", "#1c3850"];
  if (kind === "lava") return ["#ff8a30", "#c43810", "#4a1008"];
  if (kind === "cloud") return ["#d8f0ff", "#8ec4e8", "#5a9ccc"];
  if (kind === "moon") return ["#7a808c", "#3e4450", "#16181e"];
  if (kind === "stone") return ["#6a5c4c", "#3a3028", "#16120e"];
  if (kind === "night") return ["#2a3830", "#141c18", "#080c0a"];
  if (kind === "forest") return ["#8a9a52", "#5c6e32", "#2c3a1a"];
  return ["#5a3c24", "#2c1c10", "#120c08"];
}

function pitWallShade(kind: PitKind, side: "left" | "right" | "far") {
  if (kind === "snow") return side === "right" ? "#1a385888" : side === "far" ? "#2a507066" : "#ffffff33";
  if (kind === "cloud") return side === "right" ? "#8ab4d033" : side === "far" ? "#ffffff18" : "#ffffff28";
  if (kind === "lava") return side === "right" ? "#2a080888" : side === "far" ? "#4a100866" : "#ff8a3233";
  if (kind === "crystal") return side === "right" ? "#08041066" : side === "far" ? "#10081844" : "#ffffff22";
  if (kind === "night") return side === "right" ? "#00000066" : side === "far" ? "#00000044" : "#ffffff22";
  if (kind === "moon") return side === "right" ? "#080a1088" : side === "far" ? "#14182066" : "#ffffff33";
  if (kind === "stone") return side === "right" ? "#00000066" : side === "far" ? "#00000044" : "#f2e2c022";
  if (kind === "forest") return side === "right" ? "#08140866" : side === "far" ? "#10201044" : "#d8f0a022";
  if (side === "right") return "#0000004a";
  if (side === "far") return "#00000028";
  return "#00000018";
}

function groundImageFor(room: number) {
  if (room > 10 && room !== DAILY_ROOM_ID) {
    const art = worldArt[worldOf(room)];
    return artReady(art?.ground) ? art.ground : undefined;
  }
  if (room === 1) return artReady(orchardArt.ground) ? orchardArt.ground : undefined;
  const art = roomArt[Math.max(1, Math.min(10, room))];
  return artReady(art?.ground) ? art.ground : undefined;
}

function pitNoise(seed: number, step: number) {
  const n = Math.sin(seed * 0.173 + step * 1.91) * 0.62 + Math.sin(seed * 0.071 + step * 0.83) * 0.38;
  return n;
}

function tracePoly(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

function drawSoilInto(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  camera: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  band: "lip" | "face" | "full" = "full",
) {
  if (destW <= 0 || destH <= 0) return;
  const plateH = WORLD.height - WORLD.ground + 26;
  const plateW = plateH * (image.naturalWidth / image.naturalHeight);
  const sy = band === "face" ? image.naturalHeight * 0.34 : 0;
  const sh = band === "lip" ? image.naturalHeight * 0.4 : band === "face" ? image.naturalHeight * 0.66 : image.naturalHeight;
  const worldLeft = destX + camera;
  let drawn = 0;
  while (drawn < destW - 0.2) {
    const worldX = worldLeft + drawn;
    const tile = Math.floor(worldX / plateW);
    const local = worldX - tile * plateW;
    const take = Math.min(destW - drawn, Math.max(0.5, plateW - local));
    const sx = (local / plateW) * image.naturalWidth;
    const sw = Math.max(1, (take / plateW) * image.naturalWidth);
    const flip = ((tile % 2) + 2) % 2 !== 0;
    if (flip) {
      ctx.save();
      ctx.translate(destX + drawn + take, destY);
      ctx.scale(-1, 1);
      ctx.drawImage(image, image.naturalWidth - sx - sw, sy, sw, sh, 0, 0, take, destH);
      ctx.restore();
    } else {
      ctx.drawImage(image, sx, sy, sw, sh, destX + drawn, destY, take, destH);
    }
    drawn += take;
  }
}

function drawPitWall(
  ctx: CanvasRenderingContext2D,
  soil: HTMLImageElement | undefined,
  camera: number,
  points: [number, number][],
  shade: string,
  band: "lip" | "face" = "face",
  falloff: [string, string] = ["#00000010", "#00000066"],
) {
  let minX = points[0][0];
  let maxX = points[0][0];
  let minY = points[0][1];
  let maxY = points[0][1];
  for (const [px, py] of points) {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  ctx.save();
  tracePoly(ctx, points);
  ctx.clip();
  if (soil) drawSoilInto(ctx, soil, camera, minX, minY, maxX - minX, maxY - minY, band);
  else {
    ctx.fillStyle = "#d8eef8";
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  }
  const fall = ctx.createLinearGradient(0, minY, 0, maxY);
  fall.addColorStop(0, falloff[0]);
  fall.addColorStop(1, falloff[1]);
  ctx.fillStyle = fall;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  ctx.fillStyle = shade;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  ctx.restore();
}

function pitMouth(seed: number, x: number, w: number): [number, number][] {
  const g = WORLD.ground;
  const h = WORLD.height;
  const leftBite = 14 + Math.abs(pitNoise(seed, 1)) * 8;
  const rightBite = 14 + Math.abs(pitNoise(seed, 2)) * 8;
  const points: [number, number][] = [[x - leftBite, g - 3]];
  const steps = Math.max(14, Math.round(w / 4.4));
  for (let i = 0; i <= steps; i += 1) {
    const px = x + (w * i) / steps;
    const jag = pitNoise(seed, 8 + i);
    const chip = i % 3 === 0 ? 2.4 : i % 2 === 0 ? 1.1 : 0;
    points.push([px + jag * 3.4, g - 3.4 + Math.abs(jag) * 7.2 + chip]);
  }
  points.push([x + w + rightBite, g - 3]);
  points.push([x + w + rightBite - 2 + pitNoise(seed, 3) * 3, g + 8]);
  points.push([x + w + 2 + pitNoise(seed, 13) * 4, g + 20]);
  points.push([x + w - 4 + pitNoise(seed, 17) * 3.5, g + 34]);
  points.push([x + w - 2 + pitNoise(seed, 15) * 3, g + 48]);
  points.push([x + w - 8 + pitNoise(seed, 19) * 3, g + 62]);
  points.push([x + w - 16, h + 3]);
  points.push([x + w * 0.72, h + 1 + pitNoise(seed, 21) * 1.4]);
  points.push([x + w * 0.46, h + 2]);
  points.push([x + w * 0.22, h + 1 + pitNoise(seed, 22) * 1.4]);
  points.push([x + 16, h + 3]);
  points.push([x + 8 + pitNoise(seed, 20) * 3, g + 62]);
  points.push([x + 2 + pitNoise(seed, 16) * 3, g + 48]);
  points.push([x + 4 + pitNoise(seed, 18) * 3.5, g + 34]);
  points.push([x - 2 + pitNoise(seed, 14) * 4, g + 20]);
  points.push([x - leftBite + 2 + pitNoise(seed, 4) * 3, g + 8]);
  return points;
}

function drawPitFloor(ctx: CanvasRenderingContext2D, kind: PitKind, x: number, w: number, seed: number, time: number) {
  const [top, mid, deep] = pitFloor(kind);
  const floorY = WORLD.height - 28;
  const floor = ctx.createLinearGradient(0, floorY - 10, 0, WORLD.height);
  floor.addColorStop(0, top);
  floor.addColorStop(0.45, mid);
  floor.addColorStop(1, deep);
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(x - 10, WORLD.height + 2);
  ctx.lineTo(x - 8, floorY + 6);
  ctx.quadraticCurveTo(x + w * 0.28, floorY - 2 + pitNoise(seed, 50) * 2, x + w * 0.52, floorY + 1);
  ctx.quadraticCurveTo(x + w * 0.78, floorY + 5, x + w + 8, floorY + 4);
  ctx.lineTo(x + w + 10, WORLD.height + 2);
  ctx.closePath();
  ctx.fill();

  if (kind === "water" || kind === "wood" || kind === "shore") {
    const waterTop = kind === "shore" ? WORLD.height - 24 : WORLD.height - 32;
    const water = ctx.createLinearGradient(0, waterTop, 0, WORLD.height);
    water.addColorStop(0, kind === "shore" ? "#8ad8f0cc" : "#7ad4eecc");
    water.addColorStop(0.28, "#2a8ab0");
    water.addColorStop(1, "#063044");
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.moveTo(x - 12, WORLD.height + 2);
    ctx.lineTo(x - 12, waterTop + 5);
    for (let px = x - 12; px <= x + w + 12; px += 4) {
      ctx.lineTo(px, waterTop + Math.sin(time * 3.6 + px * 0.11 + seed) * 2.4);
    }
    ctx.lineTo(x + w + 12, WORLD.height + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f4fdffcc";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let px = x - 6; px <= x + w + 6; px += 4) {
      const py = waterTop + 1.5 + Math.sin(time * 3.6 + px * 0.11 + seed) * 2.4;
      if (px === x - 6) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffffff99";
    ctx.beginPath();
    ctx.ellipse(x + w * 0.32, waterTop + 9 + Math.sin(time * 2.2 + seed) * 1.1, 8, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.68, waterTop + 13 + Math.cos(time * 1.8 + seed) * 1.1, 6, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (kind === "lava") {
    const pulse = 0.62 + Math.sin(time * 5.2 + seed * 0.02) * 0.2;
    const lavaTop = WORLD.height - 26;
    const glow = ctx.createRadialGradient(x + w * 0.5, WORLD.height - 6, 4, x + w * 0.5, WORLD.height - 4, w * 0.72);
    glow.addColorStop(0, `rgba(255, 220, 90, ${pulse})`);
    glow.addColorStop(0.5, `rgba(255, 90, 20, ${0.78 * pulse})`);
    glow.addColorStop(1, "rgba(80, 12, 4, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 8, lavaTop - 18, w + 16, 48);
    ctx.fillStyle = `rgba(255, 118, 24, ${0.94})`;
    ctx.beginPath();
    ctx.moveTo(x - 8, WORLD.height + 2);
    ctx.lineTo(x - 8, lavaTop + 5);
    for (let px = x - 8; px <= x + w + 8; px += 5) {
      ctx.lineTo(px, lavaTop + Math.sin(time * 4.4 + px * 0.12 + seed) * 2.4);
    }
    ctx.lineTo(x + w + 8, WORLD.height + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe7a0";
    ctx.globalAlpha = 0.5 + pulse * 0.28;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.46, lavaTop + 5, Math.max(12, w * 0.28), 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i += 1) {
      const bx = x + 12 + ((i * 17 + seed) % Math.max(12, w - 24));
      const by = lavaTop + 7 + ((time * 16 + i * 6) % 14);
      ctx.fillStyle = i % 2 ? "#ffd27acc" : "#fff1c0aa";
      ctx.beginPath();
      ctx.arc(bx, by, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (kind === "cloud") {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i += 1) {
      const cx = x + 6 + i * (w / 3.5) + Math.sin(time * 0.6 + i + seed) * 1.6;
      const cy = WORLD.height - 10 - (i % 2) * 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13, 6.2, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy - 3, 8, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (kind === "crystal") {
    const gems = ["#d7b6ff", "#7af0ff", "#f0c8ff", "#9dffd8"];
    for (let i = 0; i < 4; i += 1) {
      const gx = x + 12 + i * ((w - 22) / 3);
      const gy = WORLD.height - 13 - (i % 2) * 5;
      const glow = ctx.createRadialGradient(gx, gy, 1, gx, gy, 13);
      glow.addColorStop(0, `${gems[i]}cc`);
      glow.addColorStop(1, `${gems[i]}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gems[i];
      ctx.beginPath();
      ctx.moveTo(gx, gy - 10);
      ctx.lineTo(gx + 4.6, gy);
      ctx.lineTo(gx, gy + 6);
      ctx.lineTo(gx - 4.6, gy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffffaa";
      ctx.fillRect(gx - 1, gy - 6, 1.4, 4);
    }
  }

  if (kind === "snow") {
    ctx.fillStyle = "#d7ebf6";
    ctx.beginPath();
    ctx.moveTo(x - 8, WORLD.height + 2);
    ctx.quadraticCurveTo(x + w * 0.3, WORLD.height - 18, x + w * 0.55, WORLD.height - 13);
    ctx.quadraticCurveTo(x + w * 0.8, WORLD.height - 20, x + w + 8, WORLD.height - 11);
    ctx.lineTo(x + w + 8, WORLD.height + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.ellipse(x + w * 0.34, WORLD.height - 16, 10, 3.2, -0.1, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.68, WORLD.height - 14, 8, 2.6, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7aa4c0";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + 10, WORLD.height - 16);
    ctx.quadraticCurveTo(x + w * 0.45, WORLD.height - 8, x + w - 12, WORLD.height - 15);
    ctx.stroke();
  }

  if (kind === "sand" || kind === "moon" || kind === "stone" || kind === "earth" || kind === "night" || kind === "shore" || kind === "forest") {
    ctx.fillStyle = kind === "sand" || kind === "shore" ? "#8a5424" : kind === "moon" ? "#6a6e78" : kind === "stone" ? "#5a4c3c" : kind === "night" ? "#1a222c" : kind === "forest" ? "#4a5c28" : "#2a1a10";
    for (let i = 0; i < 6; i += 1) {
      const sx = x + 10 + ((i * 17 + seed) % Math.max(14, w - 20));
      const sy = WORLD.height - 8 - (i % 3) * 4;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.4 + (i % 2), 1.9, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (kind === "sand") {
    ctx.strokeStyle = "#f6d7a088";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      const y = WORLD.height - 18 + i * 5;
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.quadraticCurveTo(x + w * 0.5, y - 2.4, x + w - 8, y + 1);
      ctx.stroke();
    }
  }
}

function drawPitDetails(ctx: CanvasRenderingContext2D, kind: PitKind, x: number, w: number, seed: number) {
  const top = WORLD.ground;
  if (kind === "earth" || kind === "night" || kind === "wood" || kind === "water" || kind === "forest") {
    ctx.strokeStyle = kind === "night" ? "#3a4a30" : kind === "forest" ? "#c4a060" : "#3a2414";
    ctx.lineWidth = kind === "forest" ? 2.1 : 1.6;
    for (let i = 0; i < 5; i += 1) {
      const rx = x + 7 + i * (w / 5.1);
      const len = 14 + Math.abs(pitNoise(seed, 20 + i)) * 16;
      ctx.beginPath();
      ctx.moveTo(rx, top + 3);
      ctx.quadraticCurveTo(rx + 6, top + len * 0.5, rx - 3, top + len);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx + 1, top + len * 0.45);
      ctx.quadraticCurveTo(rx + 7, top + len * 0.7, rx + 4, top + len * 0.85);
      ctx.stroke();
      ctx.lineWidth = 1.6;
    }
  }
  if (kind === "crystal" || kind === "stone") {
    ctx.fillStyle = kind === "crystal" ? "#8a78b0" : "#4a4034";
    for (let i = 0; i < 4; i += 1) {
      const sx = x + 10 + i * (w / 4.1);
      const len = 9 + (i % 2) * 7 + Math.abs(pitNoise(seed, 24 + i)) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - 3.2, top + 2);
      ctx.lineTo(sx + 3.2, top + 2);
      ctx.lineTo(sx + pitNoise(seed, 28 + i), top + len);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (kind === "snow") {
    ctx.fillStyle = "#f4fbff";
    ctx.strokeStyle = "#c5dcec";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 4; i += 1) {
      const sx = x + 9 + i * (w / 4.2);
      const len = 11 + (i % 2) * 6;
      ctx.beginPath();
      ctx.moveTo(sx - 2.5, top + 2);
      ctx.lineTo(sx + 2.5, top + 2);
      ctx.lineTo(sx, top + len);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (kind === "lava") {
    ctx.strokeStyle = "#ff7a28cc";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 7, top + 16);
    ctx.lineTo(x + 13, top + 32);
    ctx.lineTo(x + 8, top + 50);
    ctx.moveTo(x + w - 9, top + 14);
    ctx.lineTo(x + w - 15, top + 34);
    ctx.lineTo(x + w - 10, top + 52);
    ctx.stroke();
    ctx.fillStyle = "#ffb05055";
    ctx.fillRect(x + 4, top + 8, 8, WORLD.height - top - 20);
    ctx.fillRect(x + w - 12, top + 8, 8, WORLD.height - top - 20);
  }
  if (kind === "sand" || kind === "shore") {
    ctx.strokeStyle = "#c4924a66";
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i += 1) {
      const y = top + 18 + i * 14;
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.quadraticCurveTo(x + w * 0.5, y + 3, x + w - 6, y - 1);
      ctx.stroke();
    }
  }
  if (kind === "moon") {
    ctx.strokeStyle = "#c8ccd488";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i += 1) {
      const left = i < 2;
      const sx = left ? x + 10 : x + w - 12;
      const sy = top + 16 + (i % 2) * 18;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 6.2, 2.8, 0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#2a2e3888";
      ctx.beginPath();
      ctx.ellipse(sx + 1, sy + 1, 3.4, 1.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "stone") {
    ctx.fillStyle = "#2a2218";
    for (let i = 0; i < 3; i += 1) {
      const sx = x + 12 + i * (w / 3.4);
      const len = 8 + (i % 2) * 5;
      ctx.beginPath();
      ctx.moveTo(sx - 2.4, top + 3);
      ctx.lineTo(sx + 2.4, top + 3);
      ctx.lineTo(sx, top + len);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (kind === "forest") {
    ctx.fillStyle = "#6a8a38";
    for (let i = 0; i < 5; i += 1) {
      const sx = i < 3 ? x + 4 + i * 5 : x + w - 8 - (i - 3) * 5;
      ctx.beginPath();
      ctx.ellipse(sx, top + 8 + (i % 2) * 3, 4.4, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitLip(ctx: CanvasRenderingContext2D, kind: PitKind, soil: HTMLImageElement | undefined, camera: number, x: number, w: number, seed: number) {
  const g = WORLD.ground;
  if (kind === "cloud") {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 6; i += 1) {
      const left = i < 3;
      const cx = left ? x - 4 + i * 6 : x + w + 4 - (i - 3) * 6;
      const cy = g - 1 + Math.abs(pitNoise(seed, 30 + i)) * 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9 + (i % 2) * 2.4, 4.6, left ? -0.25 : 0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + (left ? 5 : -5), cy - 2, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i += 1) {
      const cx = x + 6 + i * (w / 3.6);
      if (cx > x + w * 0.3 && cx < x + w * 0.7) continue;
      ctx.beginPath();
      ctx.ellipse(cx, g + 0.6 + Math.abs(pitNoise(seed, 40 + i)) * 1.8, 9, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 5, g - 1.4, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  const chunks: [number, number][][] = [
    [
      [x - 18, g - 7],
      [x - 4, g - 9 + pitNoise(seed, 11)],
      [x + 12, g - 2],
      [x + 9, g + 6],
      [x + 2, g + 11],
      [x - 8, g + 8],
      [x - 18, g + 1],
    ],
    [
      [x - 2, g - 4],
      [x + 8, g - 7],
      [x + 16, g - 0.6],
      [x + 11, g + 6],
      [x + 1, g + 4],
    ],
    [
      [x + w - 12, g - 2],
      [x + w + 4, g - 9 + pitNoise(seed, 12)],
      [x + w + 18, g - 7],
      [x + w + 18, g + 1],
      [x + w + 8, g + 8],
      [x + w - 2, g + 11],
      [x + w - 9, g + 6],
    ],
    [
      [x + w - 16, g - 0.6],
      [x + w - 8, g - 7],
      [x + w + 2, g - 4],
      [x + w - 1, g + 4],
      [x + w - 11, g + 6],
    ],
  ];
  if (soil) {
    for (const chunk of chunks) drawPitWall(ctx, soil, camera, chunk, "#00000010", "lip");
  }

  if (kind === "stone") {
    for (let i = 0; i < 6; i += 1) {
      const left = i < 3;
      const sx = left ? x - 10 + i * 6 : x + w + 2 + (i - 3) * 6;
      ctx.fillStyle = i % 2 ? "#8a7864" : "#5c5044";
      ctx.beginPath();
      ctx.moveTo(sx - 4.2, g - 1);
      ctx.lineTo(sx + 1.4, g - 3.4);
      ctx.lineTo(sx + 4.6, g + 1.2);
      ctx.lineTo(sx + 0.6, g + 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1c1612aa";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }
  if (kind === "moon") {
    ctx.fillStyle = "#d0d4dc";
    for (let i = 0; i < 4; i += 1) {
      const sx = i < 2 ? x - 4 + i * 8 : x + w - 2 + (i - 2) * 8;
      ctx.beginPath();
      ctx.ellipse(sx, g + 1.5, 5.4, 2.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "forest") {
    ctx.fillStyle = "#7aaa3e";
    for (let i = 0; i < 6; i += 1) {
      const sx = i < 3 ? x - 6 + i * 5 : x + w + 1 + (i - 3) * 5;
      ctx.beginPath();
      ctx.ellipse(sx, g - 0.5, 4.6, 2.1, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = kind === "snow" ? "#ffffffaa" : kind === "lava" ? "#ff8a4066" : kind === "sand" || kind === "shore" ? "#f0d09088" : "#00000033";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x - 8, g - 1);
  ctx.quadraticCurveTo(x + 2, g + 2.4, x + 10, g + 0.4);
  ctx.moveTo(x + w - 10, g + 0.4);
  ctx.quadraticCurveTo(x + w - 2, g + 2.4, x + w + 8, g - 1);
  ctx.stroke();

  if (kind === "earth" || kind === "night" || kind === "forest") {
    ctx.strokeStyle = kind === "night" ? "#6a8a48" : kind === "forest" ? "#8fbf4a" : "#7dbe4a";
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 5; i += 1) {
      const gx = i < 3 ? x - 5 + i * 4.5 : x + w + 1 + (i - 3) * 4.5;
      ctx.beginPath();
      ctx.moveTo(gx, g + 1);
      ctx.quadraticCurveTo(gx + 1.5, g - 6, gx - 1, g - 9 - (i % 2) * 2);
      ctx.stroke();
    }
  }
  if (kind === "snow") {
    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.ellipse(x - 2, g - 1, 7, 2.6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(x + w + 2, g - 1, 7, 2.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitMasonry(ctx: CanvasRenderingContext2D, kind: PitKind, x: number, w: number, seed: number) {
  const top = WORLD.ground;
  if (kind === "moon") {
    ctx.fillStyle = "#9aa0aa";
    for (let i = 0; i < 6; i += 1) {
      const left = i < 3;
      const sx = left ? x + 8 + (i % 2) * 3 : x + w - 10 - (i % 2) * 3;
      const sy = top + 14 + (i % 3) * 16;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5.4, 2.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3a404c";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = "#d5d8e0";
    for (let i = 0; i < 4; i += 1) {
      const sx = i < 2 ? x + 7 + i * 5 : x + w - 12 + (i - 2) * 5;
      ctx.beginPath();
      ctx.moveTo(sx, top + 8 + (i % 2) * 6);
      ctx.lineTo(sx + 4, top + 14 + (i % 2) * 6);
      ctx.lineTo(sx - 1, top + 18 + (i % 2) * 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (kind === "forest") {
    ctx.fillStyle = "#7aaa42";
    for (let i = 0; i < 6; i += 1) {
      const left = i < 3;
      const sx = left ? x + 6 + (i % 2) * 4 : x + w - 8 - (i % 2) * 4;
      ctx.beginPath();
      ctx.ellipse(sx, top + 10 + i * 8, 5.6, 2.6, left ? 0.3 : -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#c4a06088";
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i += 1) {
      const y = top + 18 + i * 16;
      ctx.beginPath();
      ctx.moveTo(x + 5, y);
      ctx.quadraticCurveTo(x + w * 0.5, y + 3, x + w - 5, y - 1);
      ctx.stroke();
    }
    ctx.fillStyle = "#5a3c22";
    for (let i = 0; i < 4; i += 1) {
      const sx = x + 8 + i * (w / 4.2);
      ctx.beginPath();
      ctx.ellipse(sx, top + 22 + (i % 2) * 14, 3.2, 1.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStoneBricks(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  lit: boolean,
) {
  const rowH = 11;
  let row = 0;
  for (let y = y0; y < y1 + 2; y += rowH, row += 1) {
    const shift = row % 2 === 0 ? 0 : 8;
    const tone = lit
      ? row % 3 === 0
        ? "#c4b094"
        : row % 2 === 0
          ? "#9a8870"
          : "#b09c82"
      : row % 3 === 0
        ? "#5a4e42"
        : row % 2 === 0
          ? "#3e342c"
          : "#4c4036";
    ctx.fillStyle = tone;
    ctx.fillRect(x0 - 3, y, x1 - x0 + 6, rowH - 1.5);
    ctx.fillStyle = lit ? "#efe0c866" : "#d8c8ae22";
    ctx.fillRect(x0 - 3, y, x1 - x0 + 6, 1.4);
    ctx.strokeStyle = "#16110ecc";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x0 - 3, y + rowH - 1.5);
    ctx.lineTo(x1 + 3, y + rowH - 1.5);
    for (let bx = x0 - shift - 10; bx < x1 + 12; bx += 17) {
      const jag = pitNoise(seed, row * 3 + bx) * 0.7;
      ctx.moveTo(bx, y);
      ctx.lineTo(bx + jag, y + rowH - 1.5);
    }
    ctx.stroke();
  }
}

function drawStonePit(
  ctx: CanvasRenderingContext2D,
  gap: { x: number; w: number },
  camera: number,
  soil: HTMLImageElement | undefined,
  time: number,
) {
  const x = gap.x - camera;
  const w = gap.w;
  const top = WORLD.ground - 2;
  const lip = Math.min(22, Math.max(14, w * 0.22));
  const mouth = pitMouth(gap.x, x, w);

  ctx.fillStyle = "#0000003a";
  ctx.beginPath();
  ctx.ellipse(x - 5, WORLD.ground + 3, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w + 5, WORLD.ground + 3, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  tracePoly(ctx, mouth);
  ctx.clip();

  const shaft = ctx.createLinearGradient(0, top, 0, WORLD.height);
  shaft.addColorStop(0, "#3a322c");
  shaft.addColorStop(0.38, "#1c1814");
  shaft.addColorStop(1, "#070605");
  ctx.fillStyle = shaft;
  ctx.fillRect(x - 22, top - 4, w + 44, WORLD.height - top + 8);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + lip * 0.55, top + 8, Math.max(8, w - lip * 1.1), WORLD.height - top - 10);
  ctx.clip();
  drawStoneBricks(ctx, x + lip * 0.7, top + 12, x + w - lip * 0.7, WORLD.height - 16, gap.x, false);
  const farShade = ctx.createLinearGradient(0, top, 0, WORLD.height);
  farShade.addColorStop(0, "#00000055");
  farShade.addColorStop(1, "#000000cc");
  ctx.fillStyle = farShade;
  ctx.fillRect(x, top, w, WORLD.height - top + 2);
  ctx.restore();

  ctx.save();
  tracePoly(ctx, [
    [x - 20, top - 3],
    [x + lip * 1.05, top + 1],
    [x + lip * 0.72, top + 16],
    [x + lip * 0.92, top + 30],
    [x + lip * 0.5, top + 46],
    [x + lip * 0.7, top + 62],
    [x + lip * 0.28, WORLD.height + 2],
    [x - 20, WORLD.height + 2],
  ]);
  ctx.clip();
  drawStoneBricks(ctx, x - 8, top + 2, x + lip + 4, WORLD.height, gap.x + 3, true);
  const leftShade = ctx.createLinearGradient(x - 4, 0, x + lip, 0);
  leftShade.addColorStop(0, "#00000022");
  leftShade.addColorStop(1, "#00000066");
  ctx.fillStyle = leftShade;
  ctx.fillRect(x - 12, top, lip + 16, WORLD.height - top + 2);
  ctx.restore();

  ctx.save();
  tracePoly(ctx, [
    [x + w + 20, top - 3],
    [x + w - lip * 1.05, top + 1],
    [x + w - lip * 0.72, top + 16],
    [x + w - lip * 0.92, top + 30],
    [x + w - lip * 0.5, top + 46],
    [x + w - lip * 0.7, top + 62],
    [x + w - lip * 0.28, WORLD.height + 2],
    [x + w + 20, WORLD.height + 2],
  ]);
  ctx.clip();
  drawStoneBricks(ctx, x + w - lip - 4, top + 2, x + w + 8, WORLD.height, gap.x + 9, false);
  const rightShade = ctx.createLinearGradient(x + w - lip, 0, x + w + 4, 0);
  rightShade.addColorStop(0, "#00000088");
  rightShade.addColorStop(1, "#00000033");
  ctx.fillStyle = rightShade;
  ctx.fillRect(x + w - lip - 8, top, lip + 16, WORLD.height - top + 2);
  ctx.restore();

  const torch = ctx.createRadialGradient(x + w * 0.5, top + 6, 3, x + w * 0.5, top + 18, w * 0.72);
  torch.addColorStop(0, "#ffb06038");
  torch.addColorStop(1, "#ffb06000");
  ctx.fillStyle = torch;
  ctx.fillRect(x - 8, top, w + 16, 36);

  drawPitFloor(ctx, "stone", x, w, gap.x, time);
  ctx.fillStyle = "#2a221c";
  for (let i = 0; i < 5; i += 1) {
    const sx = x + 12 + ((i * 19 + gap.x) % Math.max(16, w - 24));
    const sy = WORLD.height - 10 - (i % 3) * 3;
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy);
    ctx.lineTo(sx - 1, sy - 3.2);
    ctx.lineTo(sx + 4.4, sy - 1.4);
    ctx.lineTo(sx + 2.2, sy + 2.2);
    ctx.closePath();
    ctx.fill();
  }

  const lipShade = ctx.createLinearGradient(0, top, 0, top + 20);
  lipShade.addColorStop(0, "#00000088");
  lipShade.addColorStop(1, "#00000000");
  ctx.fillStyle = lipShade;
  ctx.fillRect(x - 14, top, w + 28, 20);

  drawPitDetails(ctx, "stone", x, w, gap.x);
  ctx.restore();

  drawPitLip(ctx, "stone", soil, camera, x, w, gap.x);
}

function drawCloudPit(ctx: CanvasRenderingContext2D, gap: { x: number; w: number }, camera: number, time: number) {
  const x = gap.x - camera;
  const w = gap.w;
  const top = WORLD.ground;
  const mouth = pitMouth(gap.x, x, w);
  ctx.save();
  tracePoly(ctx, mouth);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, top, 0, WORLD.height);
  sky.addColorStop(0, "#e8f7ff");
  sky.addColorStop(0.42, "#9fd4f2");
  sky.addColorStop(1, "#6aadd4");
  ctx.fillStyle = sky;
  ctx.fillRect(x - 24, top - 6, w + 48, WORLD.height - top + 10);

  ctx.fillStyle = "#ffffffcc";
  for (let i = 0; i < 3; i += 1) {
    const cx = x + w * (0.34 + i * 0.16) + Math.sin(time * 0.5 + i + gap.x) * 1.4;
    const cy = top + 30 + i * 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9 - i, 3.2, 0.05, 0, Math.PI * 2);
    ctx.ellipse(cx + 5, cy - 1.6, 5.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 5; i += 1) {
    const wobble = pitNoise(gap.x, 50 + i) * 1.6;
    const cy = top + 7 + i * 13;
    ctx.fillStyle = i % 2 ? "#ffffff" : "#f4fbff";
    ctx.beginPath();
    ctx.ellipse(x - 2 + wobble, cy, 8.5, 6.2, 0.18, 0, Math.PI * 2);
    ctx.ellipse(x + 3.5, cy + 3, 5.4, 4.2, -0.12, 0, Math.PI * 2);
    ctx.ellipse(x + w + 2 - wobble, cy + 1, 8.5, 6.2, -0.18, 0, Math.PI * 2);
    ctx.ellipse(x + w - 3.5, cy + 4, 5.4, 4.2, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  const rim = ctx.createLinearGradient(0, top, 0, top + 16);
  rim.addColorStop(0, "#ffffff66");
  rim.addColorStop(1, "#ffffff00");
  ctx.fillStyle = rim;
  ctx.fillRect(x - 8, top, w + 16, 16);
  drawPitFloor(ctx, "cloud", x, w, gap.x, time);
  ctx.restore();
  drawPitLip(ctx, "cloud", undefined, camera, x, w, gap.x);
}

function drawPit(ctx: CanvasRenderingContext2D, gap: { x: number; w: number }, camera: number, room: number, time: number) {
  const x = gap.x - camera;
  const w = gap.w;
  if (x > WORLD.width + 16 || x + w < -16) return;
  const kind = pitKind(room);
  const soil = groundImageFor(room);
  const top = WORLD.ground - 2;
  const lip = Math.min(20, Math.max(13, w * 0.2));
  const mouth = pitMouth(gap.x, x, w);
  if (kind === "cloud") {
    drawCloudPit(ctx, gap, camera, time);
    return;
  }
  if (kind === "stone") {
    drawStonePit(ctx, gap, camera, soil, time);
    return;
  }

  ctx.fillStyle = "#0000002a";
  ctx.beginPath();
  ctx.ellipse(x - 5, WORLD.ground + 3, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w + 5, WORLD.ground + 3, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  tracePoly(ctx, mouth);
  ctx.clip();

  const [floorTop, floorMid, floorDeep] = pitFloor(kind);
  const base = ctx.createLinearGradient(0, top, 0, WORLD.height);
  base.addColorStop(0, floorTop);
  base.addColorStop(0.42, floorMid);
  base.addColorStop(1, floorDeep);
  ctx.fillStyle = base;
  ctx.fillRect(x - 20, top - 4, w + 40, WORLD.height - top + 8);

  if (kind === "forest") {
    const moss = ctx.createLinearGradient(0, top, 0, WORLD.height);
    moss.addColorStop(0, "#7a9444");
    moss.addColorStop(0.45, "#4e642c");
    moss.addColorStop(1, "#2e4018");
    ctx.fillStyle = moss;
    ctx.fillRect(x - 12, top, w + 24, WORLD.height - top + 2);
  }

  if (soil) {
    ctx.save();
    ctx.globalAlpha = kind === "lava" ? 0.62 : kind === "snow" || kind === "moon" ? 0.48 : kind === "forest" ? 0.55 : 0.7;
    drawSoilInto(ctx, soil, camera, x + 10, top + 8, Math.max(8, w - 20), WORLD.height - top - 22, "face");
    ctx.restore();
    const depth = ctx.createLinearGradient(0, top, 0, WORLD.height);
    depth.addColorStop(0, pitWallShade(kind, "far"));
    depth.addColorStop(0.4, kind === "lava" ? "#4a100844" : kind === "snow" ? "#1c3c5888" : kind === "forest" ? "#3a4c2433" : "#00000055");
    depth.addColorStop(1, kind === "lava" ? "#ff6a2038" : kind === "snow" ? "#102838aa" : kind === "forest" ? "#2a381855" : "#00000099");
    ctx.fillStyle = depth;
    ctx.fillRect(x - 10, top, w + 20, WORLD.height - top + 2);
  }

  drawPitFloor(ctx, kind, x, w, gap.x, time);

  drawPitWall(
    ctx,
    soil,
    camera,
    [
      [x - 20, top - 3],
      [x + lip * 1.05, top + 1],
      [x + lip * 0.72, top + 16],
      [x + lip * 0.92, top + 30],
      [x + lip * 0.5, top + 46],
      [x + lip * 0.7, top + 62],
      [x + lip * 0.28, WORLD.height + 2],
      [x - 20, WORLD.height + 2],
    ],
    pitWallShade(kind, "left"),
    "face",
    kind === "forest" ? ["#6a8a3822", "#2a3c1844"] : undefined,
  );
  drawPitWall(
    ctx,
    soil,
    camera,
    [
      [x + w + 20, top - 3],
      [x + w - lip * 1.05, top + 1],
      [x + w - lip * 0.72, top + 16],
      [x + w - lip * 0.92, top + 30],
      [x + w - lip * 0.5, top + 46],
      [x + w - lip * 0.7, top + 62],
      [x + w - lip * 0.28, WORLD.height + 2],
      [x + w + 20, WORLD.height + 2],
    ],
    pitWallShade(kind, "right"),
    "face",
    kind === "forest" ? ["#6a8a3822", "#2a3c1844"] : undefined,
  );
  drawPitMasonry(ctx, kind, x, w, gap.x);

  const lipShade = ctx.createLinearGradient(0, top, 0, top + 22);
  lipShade.addColorStop(0, kind === "lava" ? "#ff6a2066" : kind === "snow" ? "#1a385888" : kind === "forest" ? "#1a281044" : "#00000078");
  lipShade.addColorStop(1, "#00000000");
  ctx.fillStyle = lipShade;
  ctx.fillRect(x - 14, top, w + 28, 22);

  drawPitDetails(ctx, kind, x, w, gap.x);
  ctx.restore();

  drawPitLip(ctx, kind, soil, camera, x, w, gap.x);
}

function drawRun(
  ctx: CanvasRenderingContext2D,
  state: RunState,
  logo: HTMLImageElement | null,
  fruits: HTMLImageElement[] | null,
  time: number,
  juice?: Juice,
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  drawBackdrop(ctx, state.room, state.camera, time, state.gaps);

  const wind = windAt(state.room, state.t);
  if (wind !== 0) {
    const windWorld = worldOf(state.room);
    ctx.strokeStyle = windWorld === 4 ? "#ffffff66" : windWorld === 9 ? "#d7e4ff55" : "#fff6c866";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i += 1) {
      const y = 78 + i * 22;
      const x = wrapX(time * (70 + wind * 1.4) + i * 46 - state.camera * 0.2, WORLD.width + 90) - 36;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 16 + wind * 0.18, y - 5, x + 34, y);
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
    drawPit(ctx, gap, state.camera, state.room, time);
  }

  for (const stone of state.stones) {
    const x = stone.x - state.camera;
    if (x > WORLD.width || x + stone.w < 0) continue;
    const y = WORLD.ground + stone.sink;
    const rock = ctx.createLinearGradient(x, y, x, y + 16);
    rock.addColorStop(0, stone.sink > 8 ? "#8aaa78" : "#e0d0a4");
    rock.addColorStop(1, stone.sink > 8 ? "#4a6a40" : "#8a7450");
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.ellipse(x + stone.w / 2, y + 6, stone.w / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d8a48";
    ctx.beginPath();
    ctx.ellipse(x + stone.w / 2, y + 2, stone.w / 2 - 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4ffe8";
    ctx.fillRect(x + 6, y, stone.w - 12, 3);
  }

  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const x = pickup.x - state.camera;
    if (x < -20 || x > WORLD.width + 20) continue;
    const near = Math.hypot(pickup.x - state.x, pickup.y - (state.y - WORLD.playerH * 0.45));
    const hidden = (state.room === 6 || worldOf(state.room) === 3) && near > pickupRadius(state.room) + 48;
    const radius = hidden ? 8 : 14;
    const bob = Math.sin(time * 4 + pickup.x * 0.04) * 1.6;
    const cy = pickup.y + bob;
    const spin = 0.28 + Math.abs(Math.cos(time * 5 + pickup.x * 0.03)) * 0.72;
    ctx.save();
    ctx.globalAlpha = hidden ? 0.5 : 1;
    ctx.translate(x, cy);
    ctx.scale(spin, 1);
    if (artReady(itemArt.coin)) {
      const size = radius * 2.15;
      ctx.drawImage(itemArt.coin, -size / 2, -size / 2, size, size);
    } else {
      drawGoldCoin(ctx, 0, 0, radius, time);
    }
    ctx.restore();
    if (!hidden && Math.sin(time * 7 + pickup.x) > 0.72) {
      ctx.fillStyle = "#fff8d0";
      ctx.fillRect(x + 8, cy - 10, 2, 2);
    }
  }

  for (const block of state.blocks) {
    const x = block.x - state.camera;
    if (x < -40 || x > WORLD.width + 40) continue;
    if (!block.broken) {
      if (artReady(itemArt.cube)) {
        ctx.drawImage(itemArt.cube, x - 2, block.y - 2, block.w + 4, block.h + 4);
      } else {
        ctx.fillStyle = "#c9843a";
        ctx.fillRect(x, block.y, block.w, block.h);
        ctx.fillStyle = "#f0c27a";
        ctx.fillRect(x + 2, block.y + 2, block.w - 4, 6);
        ctx.fillStyle = "#8a4e1c";
        ctx.fillRect(x, block.y + block.h - 4, block.w, 4);
        ctx.fillStyle = "#fff4d2";
        ctx.font = "700 16px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("?", x + block.w / 2, block.y + 20);
      }
      continue;
    }
    const age = state.t - block.brokenAt;
    if (age > 0.7) continue;
    const bits = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 0.7);
    const cube = itemArt.cube;
    bits.forEach(([dx, dy], i) => {
      const px = x + block.w / 2 + dx * (10 + age * 46);
      const py = block.y + block.h / 2 + dy * (8 + age * 28) + age * age * 90;
      if (artReady(cube)) {
        const sw = cube.naturalWidth / 2;
        const sh = cube.naturalHeight / 2;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(age * (dx + dy) * 5);
        ctx.drawImage(cube, (i % 2) * sw, i < 2 ? 0 : sh, sw, sh, -8, -8, 16, 16);
        ctx.restore();
      } else {
        ctx.fillStyle = dy < 0 ? "#f0c27a" : "#c9843a";
        ctx.fillRect(px, py, 11, 11);
      }
    });
    ctx.restore();
  }

  for (const heart of state.heartDrops) {
    if (heart.taken) continue;
    const x = heart.x - state.camera;
    if (x < -24 || x > WORLD.width + 24) continue;
    const bob = Math.sin(time * 4.2 + heart.x * 0.03) * 2;
    const cy = heart.y + bob;
    ctx.save();
    const glow = ctx.createRadialGradient(x, cy, 2, x, cy, 20);
    glow.addColorStop(0, "#ff4d6d88");
    glow.addColorStop(1, "#ff4d6d00");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    if (artReady(itemArt.heart)) {
      const pulse = 1 + Math.sin(time * 5 + heart.x) * 0.06;
      const size = 26 * pulse;
      ctx.drawImage(itemArt.heart, x - size / 2, cy - size / 2, size, size * (itemArt.heart.naturalHeight / itemArt.heart.naturalWidth));
    } else {
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.moveTo(x, cy + 8);
      ctx.bezierCurveTo(x - 14, cy - 2, x - 10, cy - 14, x, cy - 6);
      ctx.bezierCurveTo(x + 10, cy - 14, x + 14, cy - 2, x, cy + 8);
      ctx.fill();
      ctx.fillStyle = "#ffd0da";
      ctx.beginPath();
      ctx.ellipse(x - 4, cy - 4, 2.4, 1.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (state.fly && !state.fly.taken) {
    const x = state.fly.x - state.camera;
    if (x > -28 && x < WORLD.width + 28) {
      ctx.save();
      ctx.translate(x, state.fly.y + Math.sin(time * 2.4) * 3);
      ctx.font = "32px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🪽", 0, 0);
      ctx.restore();
    }
  }

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    const x = foe.x - state.camera;
    if (x < -50 || x > WORLD.width + 50) continue;
    const drawH = 52;
    const drawW = 52;
    const drawX = x + foe.w / 2 - drawW / 2;
    const drawY = (foe.swim ? foe.swimY : WORLD.ground) - drawH;
    if (foe.hidden) continue;
    if (foe.swim) {
      drawPixelFish(ctx, x + foe.w / 2, foe.swimY - 18, foe.dir, time, foe.kind);
      continue;
    }
    const art = fruits?.[foe.kind % FRUIT_COUNT];
    ctx.save();
    if (!foe.awake) ctx.globalAlpha = 0.72;
    const paintFoe = (dx: number, dy: number) => {
      if (art && art.complete && art.naturalWidth > 0) ctx.drawImage(art, dx, dy, drawW, drawH);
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
    const squashed = state.boss.hurt > 0;
    const drawH = squashed ? size.h * 0.42 : size.h;
    const drawW = squashed ? size.w * 1.28 : size.w;
    const lift = squashed ? 0 : state.boss.lift;
    const drawX = x + (size.w - drawW) / 2;
    const fruit = fruits?.[bossFruit(state.room)];
    const glow = FRUIT_GLOW[bossFruit(state.room)] ?? "#ff9a2e";
    const pulse = squashed ? 1 + Math.sin(time * 12) * 0.12 : 1;
    const glowR = size.w * (squashed ? 1.25 : 0.85) * pulse;
    ctx.save();
    const halo = ctx.createRadialGradient(x + size.w / 2, WORLD.ground - drawH * 0.55, 8, x + size.w / 2, WORLD.ground - drawH * 0.5, glowR);
    halo.addColorStop(0, squashed ? `${glow}ee` : `${glow}66`);
    halo.addColorStop(0.55, squashed ? `${glow}88` : `${glow}22`);
    halo.addColorStop(1, "#00000000");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x + size.w / 2, WORLD.ground - drawH * 0.5, glowR, 0, Math.PI * 2);
    ctx.fill();
    if (fruit && fruit.complete && fruit.naturalWidth > 0) ctx.drawImage(fruit, drawX, WORLD.ground - drawH - lift, drawW, drawH);
    else if (logo && logo.complete) ctx.drawImage(logo, drawX, WORLD.ground - drawH - lift, drawW, drawH);
    ctx.restore();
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

  for (const shot of state.foeShots) {
    if (!shot.alive) continue;
    const sx = shot.x - state.camera;
    if (sx < -16 || sx > WORLD.width + 16) continue;
    ctx.fillStyle = "#ff7a2e";
    ctx.beginPath();
    ctx.arc(sx, shot.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(sx - 1, shot.y - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!state.boss && state.bossCheer <= 0) {
    drawFlagpole(ctx, state, time);
  }
  if (state.exitWalk > 0 && Math.floor(time * 4) % 2 === 0) {
    ctx.save();
    ctx.fillStyle = "#fff6c8";
    ctx.strokeStyle = "#3a2410";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WORLD.width - 46, 196);
    ctx.lineTo(WORLD.width - 22, 210);
    ctx.lineTo(WORLD.width - 46, 224);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (juice) {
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

  const crouched = state.crouch && state.grounded && state.slide <= 0;
  const bobPhase = state.t % 2.6;
  const standing = !state.left && !state.right;
  const bob = standing && !crouched && state.grounded && state.alive && !state.won && bobPhase < 0.46
    ? Math.sin((bobPhase / 0.46) * Math.PI) * 5
    : 0;
  const wave = state.celebrate > 0 || state.bossCheer > 0 ? Math.sin((state.celebrate || state.bossCheer) * 10) * 0.18 : 0;
  const drawW = crouched ? WORLD.playerW * 1.08 : WORLD.playerW;
  const drawH = crouched ? WORLD.playerH * 0.62 : WORLD.playerH;
  const squash = juice?.squash ?? 0;
  const scaleX = 1 + squash * 0.16;
  const scaleY = 1 - squash * 0.18;
  const x = state.x - state.camera;
  const y = state.y - bob;
  ctx.save();
  ctx.fillStyle = "#00000055";
  ctx.beginPath();
  ctx.ellipse(x, Math.min(WORLD.ground + 4, y + 3), 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const facing = state.slide > 0 || state.celebrate > 0 || state.bossCheer > 0 || state.face >= 0 ? 1 : -1;
  const wingX = x + (state.slide > 0 ? 10 : 0);
  const tilt = inWater(state.room, state.x) ? Math.sin(state.t * 8) * 0.18 : state.fall > 0 ? Math.min(0.8, (2 - state.fall) * 0.5) : wave;
  const steadyWings = state.slide > 0 || state.celebrate > 0 || state.bossCheer > 0;
  if (state.fly?.taken && state.fall <= 0) {
    ctx.save();
    ctx.translate(wingX, y);
    ctx.rotate(tilt);
    ctx.scale(facing, 1);
    drawWings(ctx, 0, -drawH * 0.62, time, 1, steadyWings);
    ctx.restore();
  }
  ctx.save();
  if (state.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(wingX, y);
  ctx.rotate(tilt);
  ctx.scale(facing >= 0 ? scaleX : -scaleX, scaleY);
  if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, -drawW / 2, -drawH, drawW, drawH);
  }
  ctx.restore();

  for (let i = 0; i < 3; i += 1) {
    if (artReady(itemArt.heart)) {
      ctx.save();
      ctx.globalAlpha = i < state.hearts ? 1 : 0.28;
      ctx.drawImage(itemArt.heart, 10 + i * 18, 10, 16, 16);
      ctx.restore();
    } else {
      ctx.font = "700 16px Fredoka, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = i < state.hearts ? "#ff4d6d" : "#ffffff55";
      ctx.fillText(i < state.hearts ? "♥" : "♡", 12 + i * 16, 24);
    }
  }

}

function drawTvClose(ctx: CanvasRenderingContext2D, shot: HTMLCanvasElement, progress: number) {
  const width = WORLD.width;
  const height = WORLD.height;
  const close = Math.max(0, Math.min(1, progress));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  if (close >= 1) return;
  let drawW = width;
  let drawH = height;
  if (close < 0.62) {
    const t = close / 0.62;
    drawH = Math.max(2, height * (1 - t) * (1 - t));
  } else {
    const t = (close - 0.62) / 0.38;
    drawH = 2;
    drawW = Math.max(2, width * (1 - t) * (1 - t));
  }
  const dx = (width - drawW) / 2;
  const dy = (height - drawH) / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(shot, 0, 0, shot.width, shot.height, dx, dy, drawW, drawH);
  ctx.fillStyle = close < 0.62 ? "#fff8d8" : "#ffffff";
  ctx.globalAlpha = close < 0.62 ? 0.35 + close * 0.5 : 0.95;
  if (close < 0.62) ctx.fillRect(0, dy + drawH / 2 - 1, width, 2);
  else ctx.fillRect(dx, height / 2 - 1, drawW, 2);
  ctx.restore();
}

function drawDoorShort(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  fruit: HTMLImageElement | null,
  time: number,
  coins: number,
  opened: boolean,
  waiting: boolean,
  world: number,
) {
  const filled = Math.max(0, Math.min(10, coins));
  const slot = Math.max(0, Math.min(9, world - 1));
  const seatedAt = 4.6;
  ctx.imageSmoothingEnabled = true;
  if (artReady(itemArt.door)) {
    const scale = Math.max(WORLD.width / itemArt.door.naturalWidth, WORLD.height / itemArt.door.naturalHeight);
    const dw = itemArt.door.naturalWidth * scale;
    const dh = itemArt.door.naturalHeight * scale;
    ctx.drawImage(itemArt.door, (WORLD.width - dw) / 2, (WORLD.height - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }
  ctx.fillStyle = "#00000055";
  ctx.fillRect(0, 0, WORLD.width, 36);
  ctx.fillStyle = "#fff6d0";
  ctx.font = "700 13px Fredoka, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Porta ${filled}/10`, 16, 24);

  const ring = (index: number) => {
    const angle = -Math.PI * 0.92 + (index / 9) * Math.PI * 1.84;
    return {
      x: 180 + Math.cos(angle) * 118,
      y: 214 + Math.sin(angle) * 132,
    };
  };
  for (let i = 0; i < 10; i += 1) {
    const spot = ring(i);
    const seated = i < filled && !(i === slot && time < seatedAt && !waiting);
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = seated ? "#f7ee0044" : "#140c08aa";
    ctx.fill();
    ctx.strokeStyle = seated ? "#ffe27a" : "#f0d7a2";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (seated) {
      if (artReady(itemArt.coin)) ctx.drawImage(itemArt.coin, spot.x - 10, spot.y - 10, 20, 20);
      else drawGoldCoin(ctx, spot.x, spot.y, 8, time + i);
    }
  }

  if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.drawImage(logo, 18, 332, WORLD.playerW * 0.72, WORLD.playerH * 0.72);
  }

  if (!waiting && filled > 0 && time < seatedAt) {
    const loop = time * 2.4;
    const target = ring(slot);
    const arrive = Math.max(0, Math.min(1, (time - 3.3) / 1.3));
    const orbitX = 180 + Math.cos(loop) * 78;
    const orbitY = 210 + Math.sin(loop * 1.15) * 54;
    const cx = orbitX + (target.x - orbitX) * arrive;
    const cy = orbitY + (target.y - orbitY) * arrive;
    const spin = 0.22 + Math.abs(Math.cos(time * 9)) * 0.78;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(spin, 1);
    if (artReady(itemArt.coin)) ctx.drawImage(itemArt.coin, -14, -14, 28, 28);
    else drawGoldCoin(ctx, 0, 0, 12, time);
    ctx.restore();
  }

  if (opened && time > seatedAt) {
    ctx.fillStyle = "#ffe27a55";
    ctx.fillRect(118, 150, 124, 180);
  }
  if (opened && fruit && fruit.complete && fruit.naturalWidth > 0 && time > 6.2) {
    const rise = Math.min(1, (time - 6.2) / 0.9);
    ctx.drawImage(fruit, 150, 188 - rise * 36, 62, 72);
  }
  ctx.fillStyle = "#fff6d0";
  ctx.font = "700 14px Fredoka, sans-serif";
  ctx.textAlign = "center";
  const line = waiting
    ? "La moneta aspetta il salvataggio."
    : time >= seatedAt
      ? opened
        ? fruit ? "La porta si apre. Esce una carta." : "La moneta è entrata nel castello."
        : `La moneta è nel cerchio. ${filled}/10`
      : "La moneta gira intorno alla porta.";
  ctx.fillText(line, WORLD.width / 2, 418);
}

function drawGoldCoin(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number) {
  ctx.fillStyle = "#8a5a10";
  ctx.beginPath();
  ctx.ellipse(x, y + 1.5, radius, radius * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  const face = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, 1, x, y, radius);
  face.addColorStop(0, "#fff8d0");
  face.addColorStop(0.45, "#f7ee00");
  face.addColorStop(1, "#c88810");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.86, radius * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff3b0";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#fffdf4";
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.28, y - radius * 0.28, radius * 0.22, radius * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#a86a10";
  ctx.font = `700 ${Math.max(8, radius)}px Fredoka, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("G", x, y + 0.5);
  ctx.textBaseline = "alphabetic";
  void time;
}

export function AvocadoRun({
  best,
  cleared,
  doorCoins,
  guac,
  dailyDone,
  onClose,
  onStart,
  onFinish,
}: {
  best: number;
  cleared: number;
  doorCoins: number;
  guac: number;
  dailyDone: boolean;
  onClose: () => void;
  onStart: (room: number) => Promise<{ token?: string; seed?: string; room?: number; cleared?: number; paid?: number; error?: string }>;
  onFinish: (token: string, inputs: RunInput[]) => Promise<RunFinish>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const fruitArtRef = useRef<HTMLImageElement[] | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const resultRef = useRef<RunFinish | null>(null);
  const busyRef = useRef(false);
  const doorHaveRef = useRef(doorCoins);
  const [phase, setPhase] = useState<Phase>("map");
  const [cursor, setCursor] = useState(Math.min(LAST_ROOM, cleared + 1));
  const [mapWorld, setMapWorld] = useState<number | null>(null);
  const [worldPick, setWorldPick] = useState(worldOf(Math.min(LAST_ROOM, Math.max(1, cleared + 1))));
  const [openRooms, setOpenRooms] = useState(cleared);
  const [doorHave, setDoorHave] = useState(doorCoins);
  const [room, setRoom] = useState(1);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, coins: 0, hearts: 1 });
  const [result, setResult] = useState<RunFinish | null>(null);
  const [busy, setBusy] = useState(false);
  resultRef.current = result;
  busyRef.current = busy;
  doorHaveRef.current = doorHave;
  const [note, setNote] = useState("");
  const [paid, setPaid] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const runRef = useRef<{ token: string; seed: string; inputs: RunInput[]; taken: number; state: RunState } | null>(null);
  const held = useRef({ left: false, right: false });
  const juiceRef = useRef<Juice>({ bursts: [], squash: 0, grounded: true, coins: 0, hearts: 1, heartsTaken: 0, hits: 0, fly: false, scene: 0, bell: false, breaks: 0, fall: 0, foes: 0, intro: false, cheer: false });

  useEffect(() => {
    unlockAudio();
    loadOrchardArt();
    const image = new Image();
    image.src = "/logo.png";
    image.decoding = "async";
    logoRef.current = image;
    const fruits = FRUIT_FILES.map((name) => {
      const fruit = new Image();
      fruit.decoding = "async";
      fruit.src = `/game/foe-${name}.png`;
      return fruit;
    });
    fruitArtRef.current = fruits;
    return () => stopLevelSong();
  }, []);

  useEffect(() => {
    if (phase !== "map") return;
    const onKey = (event: KeyboardEvent) => {
      if (mapWorld === null) {
        if (event.code === "ArrowRight" || event.code === "ArrowUp") {
          event.preventDefault();
          setNote("");
          setWorldPick((value) => Math.min(10, value + 1));
        }
        if (event.code === "ArrowLeft" || event.code === "ArrowDown") {
          event.preventDefault();
          setNote("");
          setWorldPick((value) => Math.max(1, value - 1));
        }
        if (event.code === "Enter" || event.code === "Space" || event.code === "KeyZ") {
          event.preventDefault();
          openWorld(worldPick);
        }
        return;
      }
      if (event.code === "ArrowRight" || event.code === "ArrowDown") {
        event.preventDefault();
        setNote("");
        setCursor((value) => stepCursor(value, 1));
      }
      if (event.code === "ArrowLeft" || event.code === "ArrowUp") {
        event.preventDefault();
        setNote("");
        setCursor((value) => stepCursor(value, -1));
      }
      if (event.code === "Enter" || event.code === "Space" || event.code === "KeyZ") {
        event.preventDefault();
        choose(cursor);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, cursor, openRooms, mapWorld, worldPick]);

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
    if (phase !== "count" && phase !== "play" && phase !== "scene" && phase !== "short") return;
    const canvas = canvasRef.current;
    const run = runRef.current;
    if (!canvas || !run) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const ratio = Math.min(2.5, Math.max(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(WORLD.width * ratio);
    canvas.height = Math.round(WORLD.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const paint = () => drawRun(ctx, run.state, logoRef.current, fruitArtRef.current, performance.now() / 1000, juiceRef.current);
    paint();
    if (phase === "scene") {
      let frame = 0;
      let alive = true;
      const started = performance.now();
      let lastScene = started;
      let sceneAcc = 0;
      let shot: HTMLCanvasElement | null = null;
      let tvStarted = 0;
      const tickScene = (now: number) => {
        if (!alive) return;
        juiceRef.current.scene = Math.min(1, (now - started) / 4200);
        sceneAcc += Math.min(100, now - lastScene);
        lastScene = now;
        const stillLeaving = () => run.state.won && run.state.slide <= 0 && run.state.celebrate <= 0 && run.state.x - run.state.camera <= WORLD.width + 36;
        while (sceneAcc >= STEP_MS && ((run.state.won && (run.state.slide > 0 || run.state.celebrate > 0 || stillLeaving())) || run.state.exitWalk > 0)) {
          stepRun(run.state);
          sceneAcc -= STEP_MS;
        }
        if (run.state.celebrate > 0 && !juiceRef.current.cheer) {
          juiceRef.current.cheer = true;
          sfx("cheer");
        }
        const walkingOut = run.state.exitWalk > 0 || (run.state.won && run.state.x - run.state.camera <= WORLD.width + 36);
        const animating = run.state.slide > 0 || run.state.celebrate > 0;
        if (walkingOut || animating) {
          paint();
          frame = requestAnimationFrame(tickScene);
          return;
        }
        if (!shot) {
          paint();
          shot = document.createElement("canvas");
          shot.width = canvas.width;
          shot.height = canvas.height;
          shot.getContext("2d")?.drawImage(canvas, 0, 0);
          tvStarted = now;
          stopLevelSong();
          sfx("tv");
        }
        const progress = Math.min(1, (now - tvStarted) / 980);
        drawTvClose(ctx, shot, progress);
        const done = resultRef.current;
        const waiting = busyRef.current || !done;
        if (progress < 1 || waiting) {
          frame = requestAnimationFrame(tickScene);
          return;
        }
        if (done.error || !done.won || room === DAILY_ROOM_ID) setPhase("clear");
        else if (levelOf(room) === 10) setPhase("short");
        else if (room < LAST_ROOM) void begin(room + 1);
        else setPhase("clear");
      };
      frame = requestAnimationFrame(tickScene);
      return () => {
        alive = false;
        cancelAnimationFrame(frame);
      };
    }
    if (phase === "short") {
      let frame = 0;
      let alive = true;
      let playFrom = 0;
      startDoorSong();
      let openedSong = false;
      const tickShort = (now: number) => {
        if (!alive) return;
        const done = resultRef.current;
        const waiting = busyRef.current || !done;
        if (!waiting && playFrom === 0) playFrom = now;
        if (!waiting && playFrom > 0 && !openedSong && (now - playFrom) / 1000 >= 4.6) {
          openedSong = true;
          startDoorOpenSong();
          sfx("coin");
        }
        const fruitId = done?.fruitCard ? cardById(done.fruitCard)?.fruit : undefined;
        const fruitIndex = fruitId === "lemon" ? 0 : fruitId === "grape" ? 3 : fruitId === "cherry" ? 5 : -1;
        const fruit = fruitIndex >= 0 ? fruitArtRef.current?.[fruitIndex] ?? null : null;
        drawDoorShort(
          ctx,
          logoRef.current,
          fruit,
          playFrom ? (now - playFrom) / 1000 : 0,
          done?.doorCoins ?? doorHaveRef.current,
          done?.doorOpened === true,
          waiting,
          worldOf(room),
        );
        const ready = !waiting && playFrom > 0 && now - playFrom > (done?.error ? 1200 : 9200);
        if (!ready) frame = requestAnimationFrame(tickShort);
        else {
          stopLevelSong();
          const next = done?.worldsReset ? 1 : room + 1;
          if (!done?.error && done?.won && next <= LAST_ROOM) void begin(next);
          else setPhase("clear");
        }
      };
      frame = requestAnimationFrame(tickShort);
      return () => {
        alive = false;
        cancelAnimationFrame(frame);
        stopLevelSong();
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
      push("jump", down);
      if (!down) return;
      const flying = Boolean(run.state.fly?.taken) && !run.state.grounded && run.state.fall <= 0;
      sfx(flying ? "wing" : "jump");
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
          setPaused((value) => {
            pauseLevelSong(!value);
            sfx("pause");
            return !value;
          });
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
        jump(down);
      }
      if (event.code === "ArrowDown" || event.code === "KeyS") {
        event.preventDefault();
        push("down", down);
      }
      if (event.code === "KeyX" || event.code === "ShiftLeft") {
        event.preventDefault();
        push("dash", down);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    const tick = (now: number) => {
      if (!alive) return;
      if (pausedRef.current) {
        last = now;
        acc = 0;
        pauseLevelSong(true);
        paint();
        frame = requestAnimationFrame(tick);
        return;
      }
      pauseLevelSong(false);
      acc += Math.min(100, now - last);
      last = now;
      const state = run.state;
      (window as unknown as { __run?: RunState }).__run = state;
      while (acc >= STEP_MS && state.alive && !state.won && (state.t * 1000 < ROOM_MS || state.bossCheer > 0 || state.exitWalk > 0)) {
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
      if (state.coins > juice.coins) {
        juice.bursts.push({ x: state.x, y: state.y - WORLD.playerH * 0.45, life: 1 });
        juice.coins = state.coins;
        sfx("coin");
      } else if (state.coins < juice.coins) {
        juice.coins = state.coins;
      }
      if (state.heartsTaken > juice.heartsTaken) {
        juice.heartsTaken = state.heartsTaken;
        juice.hearts = state.hearts;
        juice.bursts.push({ x: state.x, y: state.y - WORLD.playerH * 0.55, life: 1 });
        sfx("heart");
      } else if (state.heartsTaken < juice.heartsTaken) {
        juice.heartsTaken = state.heartsTaken;
        juice.hearts = state.hearts;
      } else if (state.hearts < juice.hearts) {
        juice.hearts = state.hearts;
        if (state.fall <= 0) sfx("hit");
      } else if (state.hearts > juice.hearts) {
        juice.hearts = state.hearts;
      }
      const broken = state.blocks.filter((block) => block.broken).length;
      if (broken > juice.breaks) {
        juice.breaks = broken;
        sfx("break");
      } else if (broken < juice.breaks) {
        juice.breaks = broken;
      }
      if (state.fall > 0 && juice.fall <= 0) sfx("die");
      juice.fall = state.fall;
      const hits = state.boss?.hits ?? 0;
      if (hits > juice.hits) {
        juice.hits = hits;
        sfx("stomp");
      }
      const foes = state.foes.filter((foe) => foe.alive).length;
      if (foes < juice.foes) sfx("stomp");
      juice.foes = foes;
      if (state.fly?.taken && !juice.fly) {
        juice.fly = true;
        sfx("fly");
      } else if (!state.fly?.taken) {
        juice.fly = false;
      }
      if (state.bell && !juice.bell) {
        juice.bell = true;
        sfx("bell");
      }
      if (state.bossIntro > 0 && !juice.intro) {
        juice.intro = true;
        sfx("boss");
      }
      if (state.bossCheer > 0 && !juice.cheer) {
        juice.cheer = true;
        sfx("cheer");
      } else if (state.bossCheer <= 0 && !state.won) {
        juice.cheer = false;
      }
      juice.bursts = juice.bursts.map((burst) => ({ ...burst, life: burst.life - 0.06 })).filter((burst) => burst.life > 0);
      paint();
      if (shown.score !== state.score || shown.coins !== state.coins || shown.hearts !== state.hearts) {
        shown = { score: state.score, coins: state.coins, hearts: state.hearts };
        setHud(shown);
      }
      if (!state.alive || state.won || (state.t * 1000 >= ROOM_MS && state.exitWalk <= 0 && state.bossCheer <= 0)) {
        alive = false;
        juice.scene = state.won ? Math.max(juice.scene, state.slide > 0 ? 0 : 0.01) : 0;
        if (!state.won) stopLevelSong();
        setPhase(state.won ? "scene" : "over");
        setBusy(true);
        finishRef.current(run.token, run.inputs).then((done) => {
          setBusy(false);
          setResult(done);
          if (typeof done.cleared === "number") setOpenRooms(done.cleared);
          if (done.worldsReset) {
            setDoorHave(0);
            setCursor(1);
            setWorldPick(1);
            setMapWorld(null);
          } else if (typeof done.doorCoins === "number") {
            setDoorHave(done.doorCoins);
          }
          if (done.error) setNote(done.error);
        }).catch(() => {
          setBusy(false);
          setNote("Il punteggio non si è salvato. Riprova.");
          setResult({ score: 0, gained: 0, lost: 0, best: 0, coins: 0, won: false, error: "Il punteggio non si è salvato. Riprova." });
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
      if (phase === "play" && !run.state.won) stopLevelSong();
    };
  }, [phase]);

  function openWorld(world: number) {
    if (world > 1 && openRooms < (world - 1) * 10) {
      setNote("Prima finisci il mondo precedente.");
      return;
    }
    setNote("");
    setMapWorld(world);
    const first = roomId(world, 1);
    const next = Math.min(roomId(world, 10), Math.max(first, openRooms + 1));
    setCursor(next >= first && next <= roomId(world, 10) ? next : first);
  }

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

  async function begin(nextRoom = room) {
    setBusy(true);
    setNote("");
    setResult(null);
    setPaid(null);
    setRoom(nextRoom);
    const started = await onStart(nextRoom);
    setBusy(false);
    if (!started.token || !started.seed) {
      setNote(started.error || "La partita non è partita. Riprova.");
      setPhase("story");
      return;
    }
    held.current = { left: false, right: false };
    setPaused(false);
    runRef.current = { token: started.token, seed: started.seed, inputs: [], taken: 0, state: createRun(started.seed, nextRoom) };
    juiceRef.current = { bursts: [], squash: 0, grounded: true, coins: 0, hearts: 1, heartsTaken: 0, hits: 0, fly: false, scene: 0, bell: false, breaks: 0, fall: 0, foes: runRef.current.state.foes.length, intro: false, cheer: false };
    setHud({ score: 0, coins: 0, hearts: 1 });
    setPaid(Number(started.paid) || 0);
    unlockAudio();
    startLevelSong(nextRoom);
    setPhase("count");
  }

  const info = roomInfo(room);
  const sheet = (
    <div className="run-sheet" role="dialog" aria-label="Salto di Guacha">
      <div className={`run-panel${phase === "map" || phase === "count" || phase === "play" || phase === "scene" || phase === "short" ? " tight" : ""}`}>
        <div className="run-top">
          <div>
            <p className="kicker">Storia degli avocado</p>
            <h2>Salto di Guacha</h2>
            <b className="run-wallet">{guac} Guac</b>
          </div>
          <button className="run-close" type="button" onClick={() => { stopLevelSong(); onClose(); }}>Chiudi</button>
        </div>

        {phase === "map" ? (
          <div className="run-map">
            <p>{mapWorld === null ? "Scegli un mondo" : "Scegli una stanza"}</p>
            <p className="err run-map-err">{note || "\u00a0"}</p>
            {mapWorld === null ? (
              <div className="path-map overworld" aria-label="Mappa dei mondi">
                <img className="world-map world-paint" src="/game/overworld.jpg" alt="" />
                {WORLDS.map((item) => {
                  const spot = WORLD_SPOTS[item.id - 1];
                  const locked = item.id > 1 && openRooms < (item.id - 1) * 10;
                  const done = openRooms >= item.id * 10;
                  return (
                    <button
                      key={item.id}
                      className={`path-node world-node ${worldPick === item.id ? "cursor" : ""} ${locked ? "locked" : ""} ${done ? "done" : ""}`}
                      type="button"
                      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      aria-label={item.name}
                      onClick={() => {
                        setWorldPick(item.id);
                        setNote("");
                        beep(420, 0.04);
                        openWorld(item.id);
                      }}
                    >
                      <b>{item.id}</b>
                    </button>
                  );
                })}
                <button
                  className={`path-node world-node daily ${dailyDone ? "done" : ""}`}
                  type="button"
                  style={{ left: `${DAILY_SPOT.x}%`, top: `${DAILY_SPOT.y}%` }}
                  aria-label="Stanza del giorno"
                  onClick={() => {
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
                    left: `${WORLD_SPOTS[worldPick - 1].x}%`,
                    top: `${WORLD_SPOTS[worldPick - 1].y}%`,
                  }}
                />
              </div>
            ) : (
              <div className="path-map" aria-label="Mappa delle stanze">
                <RoomAtlas world={mapWorld} />
                {Array.from({ length: 10 }, (_, index) => {
                  const id = roomId(mapWorld, index + 1);
                  const spot = PATH[index];
                  const info = roomInfo(id);
                  const locked = id > openRooms + 1;
                  const done = id <= openRooms;
                  return (
                    <button
                      key={id}
                      className={`path-node ${cursor === id ? "cursor" : ""} ${locked ? "locked" : ""} ${done ? "done" : ""} ${info.boss ? "boss" : ""}`}
                      type="button"
                      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      onClick={() => {
                        setCursor(id);
                        beep(420, 0.04);
                        choose(id);
                      }}
                    >
                      <b>{index + 1}</b>
                    </button>
                  );
                })}
                <img
                  className="path-walker"
                  src="/logo.png"
                  alt=""
                  style={{
                    left: `${PATH[Math.max(0, Math.min(9, levelOf(cursor) - 1))].x}%`,
                    top: `${PATH[Math.max(0, Math.min(9, levelOf(cursor) - 1))].y}%`,
                  }}
                />
              </div>
            )}
            <p className="note">{mapWorld === null ? WORLDS[worldPick - 1]?.name : cursor === DAILY_ROOM_ID ? "Stanza del giorno" : roomInfo(cursor).name} · Porta {doorHave}/10</p>
            {mapWorld !== null ? <button className="btn ghost" type="button" onClick={() => { setMapWorld(null); setNote(""); }}>Mondi</button> : null}
            <GamePad
              play={false}
              onLeft={(down) => { if (down) { setNote(""); if (mapWorld === null) setWorldPick((value) => Math.max(1, value - 1)); else setCursor((value) => stepCursor(value, -1)); beep(360, 0.04); } }}
              onRight={(down) => { if (down) { setNote(""); if (mapWorld === null) setWorldPick((value) => Math.min(10, value + 1)); else setCursor((value) => stepCursor(value, 1)); beep(360, 0.04); } }}
              onUp={(down) => { if (down) { setNote(""); if (mapWorld === null) setWorldPick((value) => Math.min(10, value + 1)); else setCursor((value) => stepCursor(value, 1)); beep(360, 0.04); } }}
              onDown={(down) => { if (down) { setNote(""); if (mapWorld === null) setWorldPick((value) => Math.max(1, value - 1)); else setCursor((value) => stepCursor(value, -1)); beep(360, 0.04); } }}
              onGreen={(down) => { if (down) { beep(520, 0.06); if (mapWorld === null) openWorld(worldPick); else choose(cursor); } }}
              onRed={(down) => { if (!down) return; if (mapWorld !== null) setMapWorld(null); else setNote(""); }}
              onSelect={() => { choose(DAILY_ROOM_ID); beep(420, 0.05); }}
              onStart={() => { beep(520, 0.06); if (mapWorld === null) openWorld(worldPick); else choose(cursor); }}
            />
          </div>
        ) : null}

        {phase === "story" ? (
          <div className="run-ready">
            <AvocadoLogo className="logo-img run-logo" alt="" />
            <p className="kicker">{room === DAILY_ROOM_ID ? "Oggi" : `Mondo ${worldOf(room)} · ${levelOf(room)}`}</p>
            <h3>{info.name}</h3>
            <p>{info.story}</p>
            <p className="note">{info.rule}</p>
            <p className="note">{room === DAILY_ROOM_ID ? "Gratis" : `Entrata ${entryCost(room)} Guac`}</p>
            {note ? <p className="err">{note}</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { void begin(); }}>Entra</button>
            <button className="btn ghost" type="button" onClick={() => setPhase("map")}>Mappa</button>
          </div>
        ) : null}

        {phase === "clear" || phase === "over" ? (
          <div className="run-ready">
            <AvocadoLogo className={`logo-img run-logo ${phase === "clear" ? "happy-hop" : ""}`} alt="" />
            <p className="run-score">{result?.score ?? hud.score}</p>
            <p>{phase === "clear" ? (result?.worldsReset ? "La porta si è aperta. I mondi ripartono dall'orto." : result?.doorOpened ? "La porta si è aperta." : levelOf(room) === 10 && room !== DAILY_ROOM_ID ? `Mondo finito. La moneta è nella porta. ${result?.doorCoins ?? doorHave}/10.` : room === DAILY_ROOM_ID ? "Stanza del giorno finita." : "Stanza finita.") : room === DAILY_ROOM_ID ? "Guacha è caduto. La stanza del giorno si può rifare." : "Guacha è caduto."}</p>
            {result?.fruitCard && cardById(result.fruitCard) ? <p>Hai ottenuto {cardById(result.fruitCard)?.title}.</p> : null}
            {result?.gained ? <p>Hai guadagnato {result.gained} Guac</p> : null}
            {result?.lost ? <p>Hai perso {result.lost} Guac</p> : null}
            {note ? <p className="err">{note}</p> : null}
            {busy ? <p className="note">Salvo il punteggio…</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => setPhase("map")}>
              Torna alla mappa
            </button>
          </div>
        ) : null}

        {phase === "count" || phase === "play" || phase === "scene" || phase === "short" ? (
          <div className="run-play">
            <div className="run-hud">
              <span><b>{hud.score}</b> punti</span>
              <span><b>{hud.coins}</b> gettoni</span>
              <span><b>{"♥".repeat(Math.max(0, hud.hearts)) || "♡"}</b> cuori</span>
              <span><b>{room === DAILY_ROOM_ID ? "Oggi" : `${worldOf(room)}-${levelOf(room)}`}</b> stanza</span>
            </div>
            {phase === "short" ? null : <p className="run-rule">{info.rule}</p>}
            <div className="run-stage">
              <canvas ref={canvasRef} className="run-canvas" width={WORLD.width} height={WORLD.height} />
              {phase === "count" ? <div className="run-count">{count}</div> : null}
              {paused && phase === "play" ? <div className="run-count">Pausa</div> : null}
              {phase === "count" && paid !== null ? (
                <p className="run-paid">{paid > 0 ? `Hai pagato ${paid} Guac. Ti restano ${guac}.` : "Sei entrato senza pagare Guac."}</p>
              ) : null}
            </div>
            {phase !== "short" ? (
              <GamePad
                play
                onLeft={(down) => { if (!pausedRef.current) pushHold("left", down); }}
                onRight={(down) => { if (!pausedRef.current) pushHold("right", down); }}
                onUp={(down) => { if (!pausedRef.current) pushHold("jump", down); }}
                onDown={(down) => { if (!pausedRef.current) pushHold("down", down); }}
                onGreen={(down) => { if (!pausedRef.current) pushHold("jump", down); }}
                onRed={(down) => { if (!pausedRef.current) pushHold("dash", down); }}
                onSelect={() => {
                  if (phase !== "play") return;
                  held.current = { left: false, right: false };
                  pushHold("left", false);
                  pushHold("right", false);
                  setPaused((value) => {
                    pauseLevelSong(!value);
                    sfx("pause");
                    return !value;
                  });
                }}
                onStart={() => {
                  if (phase !== "play") return;
                  held.current = { left: false, right: false };
                  pushHold("left", false);
                  pushHold("right", false);
                  setPaused((value) => {
                    pauseLevelSong(!value);
                    sfx("pause");
                    return !value;
                  });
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
    if (key === "jump") {
      run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down });
      if (down) {
        const flying = Boolean(run.state.fly?.taken) && !run.state.grounded && run.state.fall <= 0;
        sfx(flying ? "wing" : "jump");
        calmTap();
      }
      return;
    }
    run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down });
  }

  return createPortal(sheet, document.body);
}
