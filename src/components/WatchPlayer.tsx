"use client";

import { useEffect, useRef } from "react";
import type { Card } from "@/lib/data";

type YoutubePlayer = {
  getPlayerState: () => number;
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
      PlayerState: { PLAYING: number };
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
  onPlaying,
  onClose,
}: {
  card: Card;
  percent: number;
  onPlaying: (playing: boolean) => void;
  onClose: () => void;
}) {
  const playing = useRef(onPlaying);
  playing.current = onPlaying;
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let player: YoutubePlayer | null = null;
    let timer = 0;
    let cancelled = false;
    loadYoutubeApi().then(() => {
      if (cancelled || !host.current || !window.YT) return;
      player = new window.YT.Player(host.current, {
        videoId: card.youtubeId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      });
      timer = window.setInterval(() => {
        if (!player || !window.YT) return;
        playing.current(player.getPlayerState() === window.YT.PlayerState.PLAYING);
      }, 1000);
    });
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      playing.current(false);
      player?.destroy();
    };
  }, [card]);

  const shown = Math.min(100, Math.max(0, Math.round(percent)));

  return (
    <div className="watch-sheet">
      <div className="watch-panel">
        <h2>{card.title}</h2>
        <p className="muted">Guarda il video fino alla fine. Poi la carta entra nella collezione.</p>
        <div className="watch-frame"><div ref={host} /></div>
        <p className="note">Visto {shown}%</p>
        <button className="btn ghost" type="button" onClick={onClose}>Chiudi</button>
      </div>
    </div>
  );
}
