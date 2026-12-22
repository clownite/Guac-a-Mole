"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Card } from "@/lib/data";

type YoutubePlayer = {
  destroy: () => void;
  getPlayerState?: () => number;
  getCurrentTime?: () => number;
};

export type PlaybackSample = { playing: boolean; position: number };

type WatchQuestion = {
  prompt: string;
  options: string[];
};

declare global {
  interface Window {
    YT?: {
      Player: new (element: HTMLElement) => YoutubePlayer;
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
  questions,
  checkpoint,
  quizPassed,
  error,
  onAnswer,
  onCheckpoint,
  onPick,
  onClose,
  onPlayback,
}: {
  card: Card;
  percent: number;
  questions: WatchQuestion[] | null;
  checkpoint: WatchQuestion | null;
  quizPassed: boolean;
  error: string;
  onAnswer: (answers: number[]) => void;
  onCheckpoint: (answer: number) => void;
  onPick: () => void;
  onClose: () => void;
  onPlayback: (sample: PlaybackSample) => void;
}) {
  const host = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<YoutubePlayer | null>(null);
  const playbackRef = useRef(onPlayback);
  const [picked, setPicked] = useState<number[]>([]);
  const [checkpointPick, setCheckpointPick] = useState<number | null>(null);
  playbackRef.current = onPlayback;

  useEffect(() => {
    let player: YoutubePlayer | null = null;
    let cancelled = false;
    const frame = host.current;
    loadYoutubeApi().then(() => {
      if (cancelled || !frame || !window.YT) return;
      player = new window.YT.Player(frame);
      playerRef.current = player;
    });
    return () => {
      cancelled = true;
      playerRef.current = null;
      player?.destroy();
    };
  }, [card]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player?.getPlayerState || !player.getCurrentTime) {
        playbackRef.current({ playing: false, position: 0 });
        return;
      }
      try {
        const position = player.getCurrentTime();
        playbackRef.current({
          playing: player.getPlayerState() === 1 && Number.isFinite(position),
          position: Number.isFinite(position) ? position : 0,
        });
      } catch {
        playbackRef.current({ playing: false, position: 0 });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [card.id]);

  useEffect(() => {
    setPicked([]);
    setCheckpointPick(null);
  }, [card.id, checkpoint?.prompt]);

  const shown = Math.min(100, Math.max(0, Math.round(percent)));
  const ready = quizPassed || (Boolean(questions?.length) && questions!.every((_, index) => picked[index] !== undefined));

  const sheet = (
    <div className="watch-sheet">
      <div className={`watch-panel${checkpoint || questions ? " asking" : ""}`}>
        <h2>{card.title}</h2>
        <p className="muted">
          {quizPassed
            ? "Il tempo del video è completo. Tieni aperto il video e prendi la carta."
            : questions
              ? "Il server ha contato il tempo del video. Tieni aperto il video e rispondi alle domande per prendere la carta."
              : checkpoint
                ? "Il server ha fermato il conteggio. Rispondi alla domanda sul video per farlo ripartire."
                : "Fai partire il video e tienilo in riproduzione. Il server conta solo i propri secondi, e a metà video chiede una domanda."}
        </p>
        <div className="watch-frame">
          <iframe
            ref={host}
            title={card.title}
            src={`https://www.youtube.com/embed/${card.youtubeId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        <p className="note">Visto {shown}%</p>
        {checkpoint && !questions && !quizPassed ? (
          <div className="watch-quiz">
            {error ? <p className="err">{error}</p> : null}
            <p>{checkpoint.prompt}</p>
            {checkpoint.options.map((option, optionIndex) => (
              <button
                key={option}
                className={`choice ${checkpointPick === optionIndex ? "on" : ""}`}
                type="button"
                onClick={() => {
                  setCheckpointPick(optionIndex);
                  onPick();
                }}
              >
                {option}
              </button>
            ))}
            <button className="btn" type="button" disabled={checkpointPick == null} onClick={() => onCheckpoint(checkpointPick ?? -1)}>
              Continua
            </button>
          </div>
        ) : null}
        {questions || quizPassed ? (
          <div className="watch-quiz">
            {error ? <p className="err">{error}</p> : null}
            {questions?.map((question, questionIndex) => (
              <div key={question.prompt}>
                <p>{question.prompt}</p>
                {question.options.map((option, optionIndex) => (
                  <button
                    key={option}
                    className={`choice ${picked[questionIndex] === optionIndex ? "on" : ""}`}
                    type="button"
                    onClick={() => {
                      const next = [...picked];
                      next[questionIndex] = optionIndex;
                      setPicked(next);
                      onPick();
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ))}
            <button className="btn" type="button" disabled={!ready} onClick={() => onAnswer(quizPassed ? [] : picked)}>
              Prendi la carta
            </button>
          </div>
        ) : null}
        <button className="btn ghost watch-close" type="button" onClick={onClose}>Chiudi</button>
      </div>
    </div>
  );

  return createPortal(sheet, document.body);
}
