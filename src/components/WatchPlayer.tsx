"use client";

import { useEffect, useRef } from "react";
import type { Card } from "@/lib/data";

type YoutubePlayer = {
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
        },
      ) => YoutubePlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYoutubeApi() {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    if (!document.querySelector("script[src='https://www.youtube.com/iframe_api']")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(script);
    }
  });
}

export function WatchPlayer({
  card,
  percent,
  onClose,
}: {
  card: Card;
  percent: number;
  onClose: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let player: YoutubePlayer | null = null;
    let cancelled = false;
    loadYoutubeApi().then(() => {
      if (cancelled || !host.current || !window.YT) return;
      player = new window.YT.Player(host.current, {
        videoId: card.youtubeId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      });
    });
    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, [card]);

  const shown = Math.min(100, Math.max(0, Math.round(percent)));

  return (
    <div className="watch-sheet">
      <div className="watch-panel">
        <h2>{card.title}</h2>
        <p className="muted">Tieni aperto il video fino alla fine. Il tempo lo conta il server, poi la carta entra nella collezione.</p>
        <div className="watch-frame"><div ref={host} /></div>
        <p className="note">Visto {shown}%</p>
        <button className="btn ghost" type="button" onClick={onClose}>Chiudi</button>
      </div>
    </div>
  );
}
