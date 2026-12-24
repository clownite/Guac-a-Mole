"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { formatCaptureDate } from "@/lib/card-piece";
import type { Card } from "@/lib/data";
import { AvocadoLogo } from "./Avocado";

function TintedAvocado({ color }: { color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const image = new Image();
    image.src = "/logo.png";
    let cancelled = false;
    image.decode().then(() => {
      if (cancelled) return;
      node.width = image.naturalWidth;
      node.height = image.naturalHeight;
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0);
      ctx.globalCompositeOperation = "color";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, node.width, node.height);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(image, 0, 0);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [color]);
  return <canvas ref={canvas} className="collectible-avo" aria-hidden="true" />;
}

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
};

const RARITY: Record<Card["rarity"], string> = {
  comune: "Comune",
  rara: "Rara",
  leggendaria: "Leggendaria",
};

export function CollectibleCard({
  card,
  owned,
  flipped,
  capture,
  onFlip,
  showcase = false,
}: {
  card: Card;
  owned: boolean;
  flipped: boolean;
  capture?: { serial: string; capturedAt: string };
  onFlip: () => void;
  showcase?: boolean;
}) {
  const look = LOOKS[card.id] ?? (card.fruit ? { material: "Frutto", stamp: card.fruit === "lemon" ? "LIMONE" : card.fruit === "cherry" ? "CILIEGIA" : "UVA" } : { material: "Avocado", stamp: "GUACHA" });
  const portrait = card.fruit ? `/game/foe-${card.fruit}.png` : "";
  const captured = capture ? formatCaptureDate(capture.capturedAt) : "";
  const className = `collectible look-${card.id} rarity-${card.rarity} ${owned ? "owned" : "locked flat"} ${flipped || showcase ? "flipped" : ""} ${showcase ? "showcase" : ""}`;
  const style = { "--glow": card.glow, "--hue": `${card.hue}deg` } as CSSProperties;
  const face = (
      <span className="collectible-inner">
        <span className="collectible-face collectible-front">
          <span className="collectible-clip">
            <span className="glare" aria-hidden="true" />
            <span className="glare late" aria-hidden="true" />
            {portrait ? <img className="collectible-avo" src={portrait} alt="" /> : <AvocadoLogo className="collectible-avo" alt="" />}
            <b>{owned ? card.title : "Carta mancante"}</b>
            <em>{owned ? "Tocca per girare" : card.fruit ? "Finisci i 10 mondi" : "Guarda il video"}</em>
          </span>
        </span>
        {owned ? (
          <span className="collectible-face collectible-back">
            <span className="collectible-clip">
              <span className="card-art" aria-hidden="true" />
              <span className="glare" aria-hidden="true" />
              <span className="glare late" aria-hidden="true" />
              <span className="card-frame">
                <span className="card-head">
                  <b>{card.title}</b>
                  <small>{RARITY[card.rarity]}</small>
                </span>
                <span className="card-window">
                  <span className="collectible-avo-wrap">
                    {portrait ? <img className="collectible-avo" src={portrait} alt="" /> : <TintedAvocado color={card.glow} />}
                  </span>
                </span>
                <span className="card-type">{look.material}</span>
                <span className="card-lore">{card.lore}</span>
                <span className="card-stats">
                  <span><i>ATK</i> {card.atk}</span>
                  <span><i>DEF</i> {card.def}</span>
                </span>
                <span className="card-foot">
                  <em>{capture ? `#${capture.serial}${captured ? ` · ${captured}` : ""}` : look.stamp}</em>
                  <span className="card-stamp">{look.stamp}</span>
                </span>
              </span>
            </span>
          </span>
        ) : null}
      </span>
  );
  if (showcase) {
    return (
      <div className={className} style={style} aria-label={`${card.title}, carta ottenuta`}>
        {face}
      </div>
    );
  }
  return (
    <button
      className={className}
      type="button"
      style={style}
      onClick={onFlip}
      aria-label={owned ? `${card.title}, tocca per girare` : card.fruit ? `Carta mancante, finisci i 10 mondi` : `Carta mancante, guarda il video`}
    >
      {face}
    </button>
  );
}
