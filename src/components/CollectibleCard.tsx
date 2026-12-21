"use client";

import type { CSSProperties } from "react";
import type { Card } from "@/lib/data";
import { AvocadoLogo } from "./Avocado";

const FINISHES = ["Lucida", "Olografica", "Satinata", "Cromo"];
const MARKS = ["Corona", "Alone", "Scintilla", "Nocciolo"];

function pieceFor(seed: string, cardId: string) {
  let hash = 2166136261;
  for (const char of `${seed}:${cardId}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const value = hash >>> 0;
  return {
    serial: (value % 9000 + 1000).toString(),
    finish: FINISHES[value % FINISHES.length],
    mark: MARKS[Math.floor(value / 7) % MARKS.length],
  };
}

export function CollectibleCard({
  card,
  owned,
  flipped,
  seed,
  onFlip,
}: {
  card: Card;
  owned: boolean;
  flipped: boolean;
  seed: string;
  onFlip: () => void;
}) {
  const piece = pieceFor(seed, card.id);
  return (
    <button
      className={`collectible ${owned ? "owned" : "locked"} ${flipped ? "flipped" : ""}`}
      type="button"
      style={{ "--glow": card.glow, "--hue": `${card.hue}deg` } as CSSProperties}
      onClick={onFlip}
      aria-label={owned ? `${card.title}, tocca per girare` : `${card.title}, guarda il video`}
    >
      <span className="collectible-inner">
        <span className="collectible-face collectible-front">
          <span className="collectible-clip">
            <span className="glare" aria-hidden="true" />
            <span className="glare late" aria-hidden="true" />
            <small>{owned ? `#${piece.serial} · ${card.rarity}` : card.rarity}</small>
            <AvocadoLogo className="collectible-avo" alt="" />
            <b>{card.title}</b>
            <em>{owned ? `${piece.finish} · ${piece.mark}` : card.blurb}</em>
          </span>
        </span>
        <span className="collectible-face collectible-back">
          <span className="collectible-clip">
            <span className="glare" aria-hidden="true" />
            <span className="glare late" aria-hidden="true" />
            <AvocadoLogo className="collectible-avo" alt="" />
            <b>{owned ? "GUACHA" : card.title}</b>
            <em>{owned ? "Tocca per girare" : "Guarda il video"}</em>
          </span>
        </span>
      </span>
    </button>
  );
}
