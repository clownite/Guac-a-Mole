"use client";

import type { CSSProperties } from "react";
import { formatCaptureDate } from "@/lib/card-piece";
import type { Card } from "@/lib/data";
import { AvocadoLogo } from "./Avocado";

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
  const look = LOOKS[card.id] ?? { material: "Avocado", stamp: "GUACHA" };
  const captured = capture ? formatCaptureDate(capture.capturedAt) : "";
  const className = `collectible look-${card.id} rarity-${card.rarity} ${owned ? "owned" : "locked flat"} ${flipped || showcase ? "flipped" : ""} ${showcase ? "showcase" : ""}`;
  const style = { "--glow": card.glow, "--hue": `${card.hue}deg` } as CSSProperties;
  const face = (
      <span className="collectible-inner">
        <span className="collectible-face collectible-front">
          <span className="collectible-clip">
            <span className="glare" aria-hidden="true" />
            <span className="glare late" aria-hidden="true" />
            <AvocadoLogo className="collectible-avo" alt="" />
            <b>{card.title}</b>
            <em>{owned ? "Tocca per girare" : "Guarda il video"}</em>
          </span>
        </span>
        {owned ? (
          <span className="collectible-face collectible-back">
            <span className="collectible-clip">
              <span className="card-art" aria-hidden="true" />
              <span className="glare" aria-hidden="true" />
              <span className="glare late" aria-hidden="true" />
              <small>{capture ? `#${capture.serial} · ${RARITY[card.rarity]}` : RARITY[card.rarity]}</small>
              <AvocadoLogo className="collectible-avo" alt="" />
              <b>{card.title}</b>
              <em>{captured ? `Catturata il ${captured}` : look.material}</em>
              <span className="card-stamp">{look.stamp}</span>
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
      aria-label={owned ? `${card.title}, tocca per girare` : `${card.title}, guarda il video`}
    >
      {face}
    </button>
  );
}
