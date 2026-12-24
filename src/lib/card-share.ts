import { formatCaptureDate } from "./card-piece";
import type { Card } from "./data";

const STAMPS: Record<string, string> = {
  ps3: "BUCATA",
  gta: "STRADA",
  nintendo: "PATTO",
  ac: "CREDO",
  rdr: "WEST",
  rockstar: "STELLA",
  zelda: "TEMPIO",
  tes: "TOMES",
  fallout: "VAULT",
  online: "SERVER",
  "fruit-lemon": "LIMONE",
  "fruit-cherry": "CILIEGIA",
  "fruit-grape": "UVA",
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

function loadLogo() {
  return loadImage("/logo.png");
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
  const logo = card.fruit ? await loadImage(`/game/foe-${card.fruit}.png`) : await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  const glow = card.glow;
  ctx.fillStyle = "#120628";
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const wash = ctx.createRadialGradient(360, 430, 40, 360, 480, 420);
  wash.addColorStop(0, `${glow}66`);
  wash.addColorStop(1, "#090314");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);

  ctx.strokeStyle = glow;
  ctx.lineWidth = 18;
  ctx.strokeRect(28, 28, SHARE_WIDTH - 56, SHARE_HEIGHT - 56);
  ctx.strokeStyle = "#ffffff55";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, SHARE_WIDTH - 96, SHARE_HEIGHT - 96);

  ctx.fillStyle = "#f7ee00";
  ctx.font = "700 28px Fredoka, sans-serif";
  ctx.textAlign = "center";
  const serial = capture ? `#${capture.serial} · ${RARITY[card.rarity]}` : RARITY[card.rarity];
  ctx.fillText(serial, 360, 110);

  const portrait = card.fruit ? logo : tintedLogo(logo, glow);
  const logoHeight = 430;
  const logoWidth = (logo.naturalWidth / logo.naturalHeight) * logoHeight;
  ctx.drawImage(portrait, (SHARE_WIDTH - logoWidth) / 2, 150, logoWidth, logoHeight);

  ctx.fillStyle = "#ffffff";
  ctx.font = "64px 'Titan One', sans-serif";
  const titleLines = wrapText(ctx, card.title, 560);
  titleLines.forEach((line, index) => {
    ctx.fillText(line, 360, 640 + index * 70);
  });

  ctx.fillStyle = "#f4e9ff";
  ctx.font = "500 30px Fredoka, sans-serif";
  const loreLines = wrapText(ctx, card.lore, 540);
  const loreTop = 640 + titleLines.length * 70 + 16;
  loreLines.forEach((line, index) => {
    ctx.fillText(line, 360, loreTop + index * 38);
  });

  ctx.fillStyle = glow;
  ctx.font = "700 34px Fredoka, sans-serif";
  ctx.fillText(`ATK ${card.atk}    DEF ${card.def}`, 360, 930);

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 26px Fredoka, sans-serif";
  const captured = capture ? `Catturata il ${formatCaptureDate(capture.capturedAt)}` : "";
  if (captured) ctx.fillText(captured, 360, 980);

  ctx.fillStyle = glow;
  ctx.font = "700 22px Fredoka, sans-serif";
  ctx.fillText(STAMPS[card.id] ?? "GUACHA", 360, 1024);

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
