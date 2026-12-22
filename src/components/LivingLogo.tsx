"use client";

import { useEffect, useRef } from "react";

const W = 448;
const H = 607;
const SMILE: [number, number][] = [
  [164, 326], [174, 318], [196, 314], [220, 310], [244, 306],
  [264, 302], [278, 300], [290, 306], [292, 316], [282, 328],
  [266, 340], [246, 350], [222, 354], [200, 352], [182, 344], [166, 334],
];
const BOX = { x: 158, y: 296, w: 136, h: 62 };
const CENTER_Y = 331;
const WAIT_MS = 3600;
const CLOSE_MS = 720;
const HOLD_MS = 280;
const OPEN_MS = 780;

function ease(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

function smileMask() {
  const mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const ctx = mask.getContext("2d");
  if (!ctx) return mask;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(SMILE[0][0], SMILE[0][1]);
  for (const [x, y] of SMILE.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  return mask;
}

function faceAbove(data: Uint8ClampedArray, mask: Uint8ClampedArray, x: number) {
  for (let y = 312; y > 292; y--) {
    const i = (y * W + x) * 4;
    if (mask[i + 3] > 20) continue;
    if (data[i + 3] > 200 && data[i] > 180 && data[i + 1] > 180 && data[i + 2] < 120) {
      return [data[i], data[i + 1], data[i + 2], 255];
    }
  }
  return [236, 249, 42, 255];
}

function isGlasses(r: number, g: number, b: number, a: number) {
  return a > 200 && ((b > 150 && g > 160 && r < 140) || (r > 160 && b > 90 && g < 90));
}

function prepare(image: HTMLImageElement) {
  const source = document.createElement("canvas");
  source.width = W;
  source.height = H;
  const sctx = source.getContext("2d");
  if (!sctx) return null;
  sctx.drawImage(image, 0, 0, W, H);
  const pixels = sctx.getImageData(0, 0, W, H);
  const mask = smileMask();
  const mctx = mask.getContext("2d");
  if (!mctx) return null;
  const maskPixels = mctx.getImageData(0, 0, W, H).data;

  const base = document.createElement("canvas");
  base.width = W;
  base.height = H;
  const bctx = base.getContext("2d");
  const sprite = document.createElement("canvas");
  sprite.width = W;
  sprite.height = H;
  const pctx = sprite.getContext("2d");
  if (!bctx || !pctx) return null;
  const erased = bctx.createImageData(W, H);
  const smile = pctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (maskPixels[i + 3] > 20) {
        const fill = faceAbove(pixels.data, maskPixels, x);
        erased.data[i] = fill[0];
        erased.data[i + 1] = fill[1];
        erased.data[i + 2] = fill[2];
        erased.data[i + 3] = fill[3];
        if (!isGlasses(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2], pixels.data[i + 3])) {
          smile.data[i] = pixels.data[i];
          smile.data[i + 1] = pixels.data[i + 1];
          smile.data[i + 2] = pixels.data[i + 2];
          smile.data[i + 3] = pixels.data[i + 3];
        }
      } else {
        erased.data[i] = pixels.data[i];
        erased.data[i + 1] = pixels.data[i + 1];
        erased.data[i + 2] = pixels.data[i + 2];
        erased.data[i + 3] = pixels.data[i + 3];
      }
    }
  }
  bctx.putImageData(erased, 0, 0);
  pctx.putImageData(smile, 0, 0);
  return { source, base, sprite };
}

function drawSmile(
  ctx: CanvasRenderingContext2D,
  art: { source: HTMLCanvasElement; base: HTMLCanvasElement; sprite: HTMLCanvasElement },
  openness: number,
) {
  ctx.clearRect(0, 0, W, H);
  if (openness >= 0.995) {
    ctx.drawImage(art.source, 0, 0);
    return;
  }
  ctx.drawImage(art.base, 0, 0);
  const shut = Math.max(0, Math.min(1, (0.28 - openness) / 0.16));
  if (shut < 1) {
    const scale = Math.max(openness, 0.28);
    const height = Math.max(4, BOX.h * scale);
    const top = CENTER_Y - (CENTER_Y - BOX.y) * scale;
    ctx.save();
    ctx.globalAlpha = 1 - shut;
    ctx.beginPath();
    ctx.rect(BOX.x, top, BOX.w, height);
    ctx.clip();
    ctx.drawImage(art.sprite, 0, 0);
    ctx.restore();
  }
  if (shut > 0) {
    ctx.save();
    ctx.globalAlpha = shut;
    ctx.beginPath();
    ctx.moveTo(172, 331);
    ctx.quadraticCurveTo(222, 342, 272, 317);
    ctx.strokeStyle = "#0a0806";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }
}

export function LivingLogo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let frame = 0;
    let stopped = false;
    const image = new Image();
    image.decoding = "async";
    image.src = "/logo.png";

    const start = () => {
      const art = prepare(image);
      if (!art || stopped) return;
      const began = performance.now();
      const cycle = WAIT_MS + CLOSE_MS + HOLD_MS + OPEN_MS;
      const tick = (now: number) => {
        if (stopped) return;
        const t = (now - began) % cycle;
        let openness = 1;
        if (t > WAIT_MS && t <= WAIT_MS + CLOSE_MS) {
          openness = 1 - ease((t - WAIT_MS) / CLOSE_MS);
        } else if (t > WAIT_MS + CLOSE_MS && t <= WAIT_MS + CLOSE_MS + HOLD_MS) {
          openness = 0;
        } else if (t > WAIT_MS + CLOSE_MS + HOLD_MS) {
          openness = ease((t - WAIT_MS - CLOSE_MS - HOLD_MS) / OPEN_MS);
        }
        drawSmile(ctx, art, openness);
        canvas.style.opacity = openness >= 0.995 ? "0" : "1";
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    if (image.complete) start();
    else image.onload = start;

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span className="mascot-face">
      <img className="logo-img" src="/logo.png" alt="Logo avocado di Guach a Mole" width={448} height={607} />
      <canvas ref={canvasRef} className="mascot-smile" width={448} height={607} aria-hidden="true" />
    </span>
  );
}
