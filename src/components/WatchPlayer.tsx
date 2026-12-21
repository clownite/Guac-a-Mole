"use client";

import { useEffect, useRef, useState } from "react";
import type { Card } from "@/lib/data";

type YoutubePlayer = {
  getCurrentTime: () => number;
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
          events?: { onStateChange?: (event: { data: number }) => void };
        },
      ) => YoutubePlayer;
      PlayerState: { PLAYING: number; ENDED: number };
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
  onProgress,
  onClose,
}: {
  card: Card;
  onProgress: (ended: boolean, playing: boolean, position: number) => void;
  onClose: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const watched = useRef(0);
  const lastTime = useRef(0);
  const progress = useRef(onProgress);
  const [seen, setSeen] = useState(0);
  progress.current = onProgress;

  useEffect(() => {
    let player: YoutubePlayer | null = null;
    let timer = 0;
    let cancelled = false;
    loadYoutubeApi().then(() => {
      if (cancelled || !host.current || !window.YT) return;
      player = new window.YT.Player(host.current, {
        videoId: card.youtubeId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onStateChange: (event) => {
            if (event.data === window.YT?.PlayerState.ENDED) {
              progress.current(true, true, Math.max(player?.getCurrentTime() ?? 0, card.seconds));
            }
          },
        },
      });
      timer = window.setInterval(() => {
        if (!player || !window.YT) return;
        const playing = player.getPlayerState() === window.YT.PlayerState.PLAYING;
        const now = player.getCurrentTime();
        if (playing) {
          const delta = now - lastTime.current;
          if (delta > 0 && delta < 2.5) watched.current += delta;
          setSeen(Math.floor(watched.current));
          progress.current(false, true, now);
        }
        lastTime.current = now;
      }, 1000);
    });
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      player?.destroy();
    };
  }, [card]);

  const percent = Math.min(100, Math.round((seen / card.seconds) * 100));

  return (
    <div className="watch-sheet">
      <div className="watch-panel">
        <h2>{card.title}</h2>
        <p className="muted">Guarda il video fino alla fine. Poi la carta entra nella collezione.</p>
        <div className="watch-frame"><div ref={host} /></div>
        <p className="note">Visto {percent}%</p>
        <button className="btn ghost" type="button" onClick={onClose}>Chiudi</button>
      </div>
    </div>
  );
}
