"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvocadoLogo } from "./Avocado";
import { calmTap } from "@/lib/haptic";
import {
  ROOMS,
  ROOM_MS,
  STEP_MS,
  WORLD,
  applyInput,
  createRun,
  roomInfo,
  stepRun,
  type RunInput,
  type RunState,
} from "@/lib/run";

type Phase = "map" | "story" | "count" | "play" | "clear" | "over";

export type RunFinish = {
  score: number;
  gained: number;
  best: number;
  coins: number;
  won?: boolean;
  cleared?: number;
  error?: string;
};

function drawRun(ctx: CanvasRenderingContext2D, state: RunState, logo: HTMLImageElement | null) {
  const info = roomInfo(state.room);
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, info.boss ? "#3a1048" : "#2a0a58");
  sky.addColorStop(1, "#070210");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.fillStyle = "#120628";
  ctx.fillRect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
  ctx.fillStyle = "#7dffb3";
  ctx.fillRect(0, WORLD.ground, WORLD.width, 4);

  for (const gap of state.gaps) {
    const x = gap.x - state.camera;
    if (x > WORLD.width || x + gap.w < 0) continue;
    ctx.fillStyle = "#070210";
    ctx.fillRect(x, WORLD.ground, gap.w, WORLD.height - WORLD.ground);
  }

  for (const spike of state.spikes) {
    const x = spike.x - state.camera;
    if (x < -30 || x > WORLD.width + 30) continue;
    ctx.fillStyle = "#f000c8";
    ctx.beginPath();
    ctx.moveTo(x, WORLD.ground);
    ctx.lineTo(x + spike.w / 2, WORLD.ground - 18);
    ctx.lineTo(x + spike.w, WORLD.ground);
    ctx.fill();
  }

  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const x = pickup.x - state.camera;
    if (x < -20 || x > WORLD.width + 20) continue;
    ctx.beginPath();
    ctx.fillStyle = "#f7ee00";
    ctx.arc(x, pickup.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const foe of state.foes) {
    if (!foe.alive) continue;
    const x = foe.x - state.camera;
    if (x < -40 || x > WORLD.width + 40) continue;
    ctx.fillStyle = "#c9844a";
    ctx.beginPath();
    ctx.ellipse(x + foe.w / 2, WORLD.ground - foe.h / 2, foe.w / 2, foe.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#140824";
    ctx.fillRect(x + 10, WORLD.ground - 20, 4, 4);
    ctx.fillRect(x + 22, WORLD.ground - 20, 4, 4);
  }

  if (state.boss?.alive) {
    const x = state.boss.x - state.camera;
    ctx.fillStyle = state.boss.hurt > 0 ? "#f7ee00" : info.id === 10 ? "#f000c8" : "#7a4a22";
    ctx.beginPath();
    ctx.ellipse(x + 39, WORLD.ground - 36, 40, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#140824";
    ctx.font = "700 12px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${3 - state.boss.hits}`, x + 39, WORLD.ground - 32);
  }

  if (!state.boss) {
    const door = state.length - 70 - state.camera;
    ctx.fillStyle = "#00e7ed";
    ctx.fillRect(door, WORLD.ground - 64, 28, 64);
  }

  const drawW = WORLD.playerW;
  const drawH = WORLD.playerH;
  const x = state.x - state.camera - drawW / 2;
  const y = state.y - drawH;
  ctx.save();
  if (state.face < 0) {
    ctx.translate(x + drawW, y);
    ctx.scale(-1, 1);
    if (logo && logo.complete && logo.naturalWidth > 0) ctx.drawImage(logo, 0, 0, drawW, drawH);
  } else if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.drawImage(logo, x, y, drawW, drawH);
  }
  ctx.restore();
}

export function AvocadoRun({
  best,
  cleared,
  onClose,
  onStart,
  onFinish,
}: {
  best: number;
  cleared: number;
  onClose: () => void;
  onStart: (room: number) => Promise<{ token?: string; seed?: string; room?: number; cleared?: number; error?: string }>;
  onFinish: (token: string, inputs: RunInput[]) => Promise<RunFinish>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const [phase, setPhase] = useState<Phase>("map");
  const [cursor, setCursor] = useState(Math.min(10, cleared + 1));
  const [openRooms, setOpenRooms] = useState(cleared);
  const [room, setRoom] = useState(1);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, coins: 0 });
  const [result, setResult] = useState<RunFinish | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const runRef = useRef<{ token: string; seed: string; inputs: RunInput[]; taken: number; state: RunState } | null>(null);
  const held = useRef({ left: false, right: false });

  useEffect(() => {
    const image = new Image();
    image.src = "/logo.png";
    image.decoding = "async";
    logoRef.current = image;
  }, []);

  useEffect(() => {
    if (phase !== "map") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "ArrowRight" || event.code === "ArrowDown") {
        event.preventDefault();
        setCursor((value) => Math.min(10, value + 1));
      }
      if (event.code === "ArrowLeft" || event.code === "ArrowUp") {
        event.preventDefault();
        setCursor((value) => Math.max(1, value - 1));
      }
      if (event.code === "Enter" || event.code === "Space") {
        event.preventDefault();
        choose(cursor);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, cursor, openRooms]);

  useEffect(() => {
    if (phase !== "count") return;
    setCount(3);
    const timers = [1, 2].map((step) => window.setTimeout(() => setCount(3 - step), step * 700));
    const go = window.setTimeout(() => setPhase("play"), 2100);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(go);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "count" && phase !== "play") return;
    const canvas = canvasRef.current;
    const run = runRef.current;
    if (!canvas || !run) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(WORLD.width * ratio);
    canvas.height = Math.round(WORLD.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const paint = () => drawRun(ctx, run.state, logoRef.current);
    paint();
    if (phase !== "play") return;

    let frame = 0;
    let last = performance.now();
    let acc = 0;
    let alive = true;
    let shown = { score: 0, coins: 0 };

    const push = (key: RunInput["key"], down: boolean) => {
      const current = runRef.current;
      if (!current || !alive) return;
      current.inputs.push({ t: Math.floor(current.state.t * 1000), key, down });
    };
    const setHold = (key: "left" | "right", down: boolean) => {
      if (held.current[key] === down) return;
      held.current[key] = down;
      push(key, down);
    };
    const jump = (down: boolean) => {
      if (!down) return;
      push("jump", true);
      calmTap();
    };
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === "keydown";
      if (event.repeat && down) return;
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        event.preventDefault();
        setHold("left", down);
      }
      if (event.code === "ArrowRight" || event.code === "KeyD") {
        event.preventDefault();
        setHold("right", down);
      }
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
        event.preventDefault();
        if (down) jump(true);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    const tick = (now: number) => {
      if (!alive) return;
      acc += Math.min(100, now - last);
      last = now;
      const state = run.state;
      while (acc >= STEP_MS && state.alive && !state.won && state.t * 1000 < ROOM_MS) {
        const time = state.t * 1000;
        while (run.taken < run.inputs.length && run.inputs[run.taken].t <= time + 0.6) {
          applyInput(state, run.inputs[run.taken]);
          run.taken += 1;
        }
        stepRun(state);
        acc -= STEP_MS;
      }
      while (state.won && state.celebrate > 0) stepRun(state);
      drawRun(ctx, state, logoRef.current);
      if (shown.score !== state.score || shown.coins !== state.coins) {
        shown = { score: state.score, coins: state.coins };
        setHud(shown);
      }
      if (!state.alive || state.won || state.t * 1000 >= ROOM_MS) {
        alive = false;
        setPhase(state.won ? "clear" : "over");
        setBusy(true);
        finishRef.current(run.token, run.inputs).then((done) => {
          setBusy(false);
          setResult(done);
          if (typeof done.cleared === "number") setOpenRooms(done.cleared);
          if (done.error) setNote(done.error);
        }).catch(() => {
          setBusy(false);
          setNote("Il punteggio non si è salvato. Riprova.");
        });
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [phase]);

  function choose(id: number) {
    if (id > openRooms + 1) {
      setNote("Prima finisci la stanza precedente.");
      return;
    }
    setNote("");
    setRoom(id);
    setPhase("story");
  }

  async function begin() {
    setBusy(true);
    setNote("");
    setResult(null);
    const started = await onStart(room);
    setBusy(false);
    if (!started.token || !started.seed) {
      setNote(started.error || "La partita non è partita. Riprova.");
      return;
    }
    held.current = { left: false, right: false };
    runRef.current = { token: started.token, seed: started.seed, inputs: [], taken: 0, state: createRun(started.seed, room) };
    setHud({ score: 0, coins: 0 });
    setPhase("count");
  }

  const info = roomInfo(room);
  const sheet = (
    <div className="run-sheet" role="dialog" aria-label="Salto di Guacha">
      <div className="run-panel">
        <div className="run-top">
          <div>
            <p className="kicker">Storia degli avocado</p>
            <h2>Salto di Guacha</h2>
          </div>
          <button className="run-close" type="button" onClick={onClose}>Chiudi</button>
        </div>

        {phase === "map" ? (
          <div className="run-map">
            <p>Muovi il cursore e scegli una stanza. Alla 5 e alla 10 c&apos;è un boss: tre salti sulla testa.</p>
            <div className="room-grid">
              {ROOMS.map((item) => {
                const locked = item.id > openRooms + 1;
                return (
                  <button
                    key={item.id}
                    className={`room-cell ${cursor === item.id ? "cursor" : ""} ${locked ? "locked" : ""} ${item.boss ? "boss" : ""}`}
                    type="button"
                    onClick={() => {
                      setCursor(item.id);
                      choose(item.id);
                    }}
                  >
                    <b>{item.id}</b>
                    <span>{item.boss ? item.boss : item.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="map-pad" aria-label="Cursore">
              <button type="button" onClick={() => setCursor((value) => Math.max(1, value - 1))}>Su</button>
              <button type="button" onClick={() => setCursor((value) => Math.min(10, value + 1))}>Giù</button>
              <button type="button" className="btn" onClick={() => choose(cursor)}>Scegli</button>
            </div>
            <p className="note">Cursore sulla stanza {cursor}. Record di oggi: {best}</p>
            {note ? <p className="err">{note}</p> : null}
          </div>
        ) : null}

        {phase === "story" ? (
          <div className="run-ready">
            <AvocadoLogo className="logo-img run-logo" alt="" />
            <p className="kicker">Stanza {info.id}</p>
            <h3>{info.name}</h3>
            <p>{info.story}</p>
            <p className="note">Frecce o tasti per muoverti. Su o il tasto Salta per saltare. Sopra un seme, il salto lo ferma.</p>
            {note ? <p className="err">{note}</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { void begin(); }}>Entra</button>
            <button className="btn ghost" type="button" onClick={() => setPhase("map")}>Mappa</button>
          </div>
        ) : null}

        {phase === "clear" || phase === "over" ? (
          <div className="run-ready">
            <AvocadoLogo className={`logo-img run-logo ${phase === "clear" ? "happy-hop" : ""}`} alt="" />
            <p className="run-score">{result?.score ?? hud.score}</p>
            <p>{phase === "clear" ? (room === 10 ? "Il frutteto è salvo. Guacha fa un saltino felice." : "Stanza finita.") : "Guacha è caduto."}</p>
            {result?.gained ? <p>Hai guadagnato {result.gained} Guac</p> : null}
            {note ? <p className="err">{note}</p> : null}
            {busy ? <p className="note">Salvo il punteggio…</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => setPhase("map")}>
              {room === 10 && phase === "clear" ? "Ricomincia dalla mappa" : "Torna alla mappa"}
            </button>
          </div>
        ) : null}

        {phase === "count" || phase === "play" ? (
          <>
            <div className="run-hud">
              <span><b>{hud.score}</b> punti</span>
              <span><b>{hud.coins}</b> Guac</span>
              <span><b>{room}</b> stanza</span>
            </div>
            <div className="run-stage">
              <canvas ref={canvasRef} className="run-canvas" width={WORLD.width} height={WORLD.height} />
              {phase === "count" ? <div className="run-count">{count}</div> : null}
            </div>
            <div className="play-pad">
              <button type="button" onPointerDown={() => pushHold("left", true)} onPointerUp={() => pushHold("left", false)} onPointerLeave={() => pushHold("left", false)}>Sinistra</button>
              <button type="button" onPointerDown={() => pushHold("jump", true)}>Salta</button>
              <button type="button" onPointerDown={() => pushHold("right", true)} onPointerUp={() => pushHold("right", false)} onPointerLeave={() => pushHold("right", false)}>Destra</button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );

  function pushHold(key: RunInput["key"], down: boolean) {
    const run = runRef.current;
    if (!run || phase !== "play") return;
    if (key === "left" || key === "right") {
      if (held.current[key] === down) return;
      held.current[key] = down;
    }
    run.inputs.push({ t: Math.floor(run.state.t * 1000), key, down: key === "jump" ? true : down });
    if (key === "jump") calmTap();
  }

  return createPortal(sheet, document.body);
}
