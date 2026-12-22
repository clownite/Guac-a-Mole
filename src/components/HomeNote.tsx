"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_NOTES } from "@/lib/notes";

const FOLD_MS = 620;
const SHUT_MS = 640;
const AWAY_MS = 70_000;

function pickNote(except: string) {
  if (HOME_NOTES.length < 2) return HOME_NOTES[0] ?? "";
  let next = except;
  while (next === except) next = HOME_NOTES[Math.floor(Math.random() * HOME_NOTES.length)] ?? "";
  return next;
}

type Phase = "open" | "fold-left" | "fold-right" | "shutting" | "away" | "opening";

export function HomeNote({ name }: { name: string }) {
  const [note, setNote] = useState("");
  const [phase, setPhase] = useState<Phase>("open");
  const noteRef = useRef(note);

  useEffect(() => {
    const next = pickNote("");
    noteRef.current = next;
    setNote(next);
  }, []);

  useEffect(() => {
    if (phase === "fold-left") {
      const timer = window.setTimeout(() => setPhase("fold-right"), FOLD_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "fold-right") {
      const timer = window.setTimeout(() => setPhase("shutting"), FOLD_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "shutting") {
      const timer = window.setTimeout(() => setPhase("away"), SHUT_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "away") {
      const timer = window.setTimeout(() => {
        const next = pickNote(noteRef.current);
        noteRef.current = next;
        setNote(next);
        setPhase("opening");
      }, AWAY_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "opening") {
      const timer = window.setTimeout(() => setPhase("open"), FOLD_MS);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  return (
    <div className={`note-slot ${phase === "away" || phase === "shutting" ? "away" : ""}`}>
      <div className="note-slot-inner">
        {phase === "away" || !note ? null : (
          <button
            className={`bubble note-card ${phase}`}
            type="button"
            aria-label="Chiudi il messaggio"
            onClick={() => {
              if (phase === "open") setPhase("fold-left");
            }}
          >
            <span className="note-copy">
              <b>Ciao {name}</b>
              {note}
            </span>
            <span className={`note-flap left ${phase === "fold-left" || phase === "fold-right" || phase === "shutting" ? "shut" : ""}`} aria-hidden="true" />
            <span className={`note-flap right ${phase === "fold-right" || phase === "shutting" ? "shut" : ""}`} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
