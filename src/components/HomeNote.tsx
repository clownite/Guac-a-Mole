"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_NOTES } from "@/lib/notes";

const CLOSE_MS = 1200;
const SHUT_MS = 700;
const AWAY_MS = 70_000;

function pickNote(except: string) {
  if (HOME_NOTES.length < 2) return HOME_NOTES[0] ?? "";
  let next = except;
  while (next === except) next = HOME_NOTES[Math.floor(Math.random() * HOME_NOTES.length)] ?? "";
  return next;
}

export function HomeNote({ name }: { name: string }) {
  const [note, setNote] = useState("");
  const [phase, setPhase] = useState<"open" | "closing" | "shutting" | "away" | "opening">("open");
  const noteRef = useRef(note);

  useEffect(() => {
    const next = pickNote("");
    noteRef.current = next;
    setNote(next);
  }, []);

  useEffect(() => {
    if (phase === "closing") {
      const timer = window.setTimeout(() => setPhase("shutting"), CLOSE_MS);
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
      const timer = window.setTimeout(() => setPhase("open"), CLOSE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  return (
    <div className={`note-slot ${phase === "away" || phase === "shutting" ? "away" : ""}`}>
      <div className="note-slot-inner">
        {phase === "away" || !note ? null : (
          <button
            className={`bubble note-card ${phase === "shutting" ? "closing" : phase}`}
            type="button"
            aria-label="Chiudi il messaggio"
            onClick={() => {
              if (phase === "open") setPhase("closing");
            }}
          >
            <b>Ciao {name}</b>
            {note}
          </button>
        )}
      </div>
    </div>
  );
}
