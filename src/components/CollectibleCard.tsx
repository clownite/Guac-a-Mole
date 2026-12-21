"use client";

import type { CSSProperties } from "react";
import type { Card } from "@/lib/data";
import { AvocadoLogo } from "./Avocado";

export function CollectibleCard({
  card,
  owned,
  flipped,
  onFlip,
}: {
  card: Card;
  owned: boolean;
  flipped: boolean;
  onFlip: () => void;
}) {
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
          <small>{card.rarity}</small>
          <AvocadoLogo className="collectible-avo" alt="" />
          <b>{card.title}</b>
          <em>{card.blurb}</em>
        </span>
        <span className="collectible-face collectible-back">
          <AvocadoLogo className="collectible-avo" alt="" />
          <b>{owned ? "GUACHA" : card.title}</b>
          <em>{owned ? "Tocca per girare" : "Guarda il video"}</em>
        </span>
      </span>
    </button>
  );
}
