"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_NOTES } from "@/lib/notes";

const FOLD_MS = 620;

function pickNote(except: string) {
  if (HOME_NOTES.length < 2) return HOME_NOTES[0] ?? "";
  let next = except;
  while (next === except) next = HOME_NOTES[Math.floor(Math.random() * HOME_NOTES.length)] ?? "";
  return next;
}

type Phase = "open" | "fold-left" | "fold-right" | "shut" | "opening";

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
      const timer = window.setTimeout(() => setPhase("shut"), FOLD_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "opening") {
      const timer = window.setTimeout(() => setPhase("open"), FOLD_MS);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  const closed = phase === "fold-left" || phase === "fold-right" || phase === "shut";

  return (
    <div className="note-slot">
      <div className="note-slot-inner">
        {note ? (
          <button
            className={`bubble note-card ${phase}`}
            type="button"
            aria-label={phase === "shut" ? "Apri la cartolina" : "Chiudi la cartolina"}
            onClick={() => {
              if (phase === "open") setPhase("fold-left");
              if (phase === "shut") setPhase("opening");
            }}
          >
            <span className="note-copy">
              <b>Ciao {name}</b>
              {note}
            </span>
            <span className={`note-flap left ${closed || phase === "opening" ? "shut" : ""}`} aria-hidden="true" />
            <span className={`note-flap right ${phase === "fold-right" || phase === "shut" || phase === "opening" ? "shut" : ""}`} aria-hidden="true" />
            <span className={`note-crease ${phase === "shut" ? "show" : ""}`} aria-hidden="true" />
            <span className={`note-stamp ${phase === "shut" ? "show" : ""}`} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
