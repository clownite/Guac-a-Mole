import { formatCaptureDate } from "./card-piece";
import type { Card } from "./data";

const LOOKS: Record<string, { material: string; stamp: string }> = {
  ps3: { material: "Circuito", stamp: "BUCATA" },
  gta: { material: "Oro strada", stamp: "STRADA" },
  nintendo: { material: "Patto", stamp: "PATTO" },
  ac: { material: "Ghiaccio", stamp: "CREDO" },
  rdr: { material: "Cuoio", stamp: "WEST" },
  rockstar: { material: "Stella", stamp: "STELLA" },
  zelda: { material: "Tempio", stamp: "TEMPIO" },
  tes: { material: "Pergamena", stamp: "TOMES" },
  fallout: { material: "Metallo", stamp: "VAULT" },
  online: { material: "Server", stamp: "SERVER" },
  "fruit-lemon": { material: "Frutto", stamp: "LIMONE" },
  "fruit-cherry": { material: "Frutto", stamp: "CILIEGIA" },
  "fruit-grape": { material: "Frutto", stamp: "UVA" },
};

const RARITY: Record<Card["rarity"], string> = {
  comune: "Comune",
  rara: "Rara",
  leggendaria: "Leggendaria",
};

export const SHARE_WIDTH = 720;
export const SHARE_HEIGHT = 1080;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("logo"));
    image.src = src;
  });
}

function tintedLogo(logo: HTMLImageElement, color: string) {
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) line = next;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export async function renderCardShare(
  card: Card,
  capture?: { serial: string; capturedAt: string },
): Promise<{ image: Blob; thumb: Blob }> {
  await document.fonts.ready;
  const source = card.fruit ? await loadImage(`/game/foe-${card.fruit}.png`) : await loadImage("/logo.png");
  const portrait = card.fruit ? source : tintedLogo(source, card.glow);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const look = LOOKS[card.id] ?? { material: "Avocado", stamp: "GUACHA" };

  ctx.fillStyle = "#120628";
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const glow = ctx.createRadialGradient(360, 520, 40, 360, 540, 460);
  glow.addColorStop(0, `${card.glow}aa`);
  glow.addColorStop(1, "#090314");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);

  roundRect(ctx, 36, 28, 648, 1024, 36);
  const frame = ctx.createLinearGradient(36, 28, 684, 1052);
  frame.addColorStop(0, "#f4e7c4");
  frame.addColorStop(0.45, "#d7b56a");
  frame.addColorStop(1, "#c9a45a");
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.strokeStyle = card.glow;
  ctx.lineWidth = 10;
  ctx.stroke();

  roundRect(ctx, 62, 54, 596, 972, 22);
  ctx.fillStyle = "#fff8e8";
  ctx.fill();
  ctx.strokeStyle = "#6a4a18";
  ctx.lineWidth = 4;
  ctx.stroke();

  roundRect(ctx, 82, 74, 556, 78, 10);
  ctx.fillStyle = "#fffdf6";
  ctx.fill();
  ctx.strokeStyle = "#8a6420";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#2a1808";
  ctx.font = "700 32px 'Titan One', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(card.title, 98, 124, 390);
  ctx.fillStyle = "#6a3d08";
  ctx.font = "700 18px Fredoka, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(RARITY[card.rarity].toUpperCase(), 620, 122);

  roundRect(ctx, 82, 168, 556, 470, 12);
  const art = ctx.createRadialGradient(360, 390, 20, 360, 400, 280);
  art.addColorStop(0, card.glow);
  art.addColorStop(1, "#090314");
  ctx.fillStyle = art;
  ctx.fill();
  ctx.strokeStyle = "#8a6420";
  ctx.lineWidth = 4;
  ctx.stroke();
  const artH = 360;
  const artW = (portrait.width / portrait.height) * artH;
  ctx.drawImage(portrait, 360 - artW / 2, 220, artW, artH);

  ctx.fillStyle = "#5a3a10";
  ctx.font = "700 18px Fredoka, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(look.material.toUpperCase(), 90, 668);

  roundRect(ctx, 82, 684, 556, 120, 8);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.strokeStyle = "#c4a15a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#2a1808";
  ctx.font = "500 24px Fredoka, sans-serif";
  const lore = wrapText(ctx, card.lore, 510);
  lore.forEach((line, index) => ctx.fillText(line, 102, 724 + index * 30));

  const stat = (x: number, label: string, value: number) => {
    roundRect(ctx, x, 822, 268, 64, 8);
    const fill = ctx.createLinearGradient(x, 822, x, 886);
    fill.addColorStop(0, "#fff8e4");
    fill.addColorStop(1, "#ecd39a");
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "#8a6420";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#6a3d08";
    ctx.font = "700 18px Fredoka, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, x + 16, 862);
    ctx.fillStyle = "#2a1808";
    ctx.font = "700 28px Fredoka, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(value), x + 250, 864);
  };
  stat(82, "ATK", card.atk);
  stat(370, "DEF", card.def);

  ctx.fillStyle = "#5a3a10";
  ctx.font = "500 20px Fredoka, sans-serif";
  ctx.textAlign = "left";
  const foot = capture ? `#${capture.serial} · ${formatCaptureDate(capture.capturedAt)}` : look.stamp;
  ctx.fillText(foot, 90, 940, 400);

  roundRect(ctx, 500, 910, 138, 40, 20);
  ctx.fillStyle = "#2a1808";
  ctx.fill();
  ctx.fillStyle = "#f7ee00";
  ctx.font = "700 16px Fredoka, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(look.stamp, 569, 936);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("jpeg");
  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = 360;
  thumbCanvas.height = 540;
  const thumbCtx = thumbCanvas.getContext("2d");
  if (!thumbCtx) throw new Error("canvas");
  thumbCtx.drawImage(canvas, 0, 0, 360, 540);
  const thumb = await new Promise<Blob | null>((resolve) => thumbCanvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!thumb) throw new Error("jpeg");
  return { image: blob, thumb };
}

export function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      resolve(value.includes(",") ? value.slice(value.indexOf(",") + 1) : value);
    };
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(blob);
  });
}
