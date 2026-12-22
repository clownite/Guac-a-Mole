"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvocadoLogo } from "./Avocado";
import { RUN_MS, STEP_MS, WORLD, createRun, stepRun, type RunState } from "@/lib/run";

type Phase = "ready" | "count" | "play" | "over";

export type RunFinish = {
  score: number;
  gained: number;
  best: number;
  coins: number;
  error?: string;
};

function haptic(kind: "light" | "medium") {
  const buzz = (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { impactOccurred?: (style: string) => void } } } }).Telegram?.WebApp?.HapticFeedback;
  buzz?.impactOccurred?.(kind);
}

function drawRun(ctx: CanvasRenderingContext2D, state: RunState, logo: HTMLImageElement | null, sparks: { x: number; y: number; life: number }[]) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, "#2a0a58");
  sky.addColorStop(0.55, "#140628");
  sky.addColorStop(1, "#070210");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.fillStyle = "rgba(0, 231, 237, 0.16)";
  ctx.beginPath();
  ctx.arc(300, 70, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(240, 0, 200, 0.14)";
  ctx.beginPath();
  ctx.arc(48, 120, 34, 0, Math.PI * 2);
  ctx.fill();

  const hill = (offset: number, color: string, base: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, WORLD.height);
    for (let x = 0; x <= WORLD.width; x += 18) {
      const y = base + Math.sin((x + state.camera * offset) * 0.02) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(WORLD.width, WORLD.height);
    ctx.fill();
  };
      hill(0.18, "#1b0840", 276);
      hill(0.34, "#240a4e", 306);

  ctx.fillStyle = "#120628";
  ctx.fillRect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
  ctx.fillStyle = "#00e7ed";
  ctx.fillRect(0, WORLD.ground, WORLD.width, 4);
  ctx.fillStyle = "#f000c8";
  ctx.fillRect(0, WORLD.ground + 4, WORLD.width, 3);

  for (const gap of state.gaps) {
    const x = gap.x - state.camera;
    if (x > WORLD.width || x + gap.w < 0) continue;
    ctx.fillStyle = "#070210";
    ctx.fillRect(x, WORLD.ground, gap.w, WORLD.height - WORLD.ground);
    ctx.fillStyle = "#f000c8";
    ctx.fillRect(x, WORLD.ground, 3, 18);
    ctx.fillRect(x + gap.w - 3, WORLD.ground, 3, 18);
  }

  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const x = pickup.x - state.camera;
    if (x < -20 || x > WORLD.width + 20) continue;
    const bob = Math.sin(state.t * 6 + pickup.x) * 3;
    ctx.beginPath();
    ctx.fillStyle = "#f7ee00";
    ctx.arc(x, pickup.y + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#140824";
    ctx.font = "800 11px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("G", x, pickup.y + bob + 4);
  }

  for (const spark of sparks) {
    ctx.globalAlpha = Math.max(0, spark.life);
    ctx.fillStyle = "#f7ee00";
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const squash = state.hop > 0 ? 1.06 : state.grounded ? 1 : 0.96;
  const drawW = WORLD.playerW * squash;
  const drawH = WORLD.playerH / squash;
  const x = WORLD.playerX + (WORLD.playerW - drawW) / 2;
  const y = state.y - drawH;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.drawImage(logo, x, y, drawW, drawH);
  }
  ctx.restore();
}

export function AvocadoRun({
  best,
  onClose,
  onStart,
  onFinish,
}: {
  best: number;
  onClose: () => void;
  onStart: () => Promise<{ token?: string; seed?: string; error?: string }>;
  onFinish: (token: string, taps: number[]) => Promise<RunFinish>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const [phase, setPhase] = useState<Phase>("ready");
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, left: 40, coins: 0 });
  const [result, setResult] = useState<RunFinish | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const runRef = useRef<{ token: string; seed: string; taps: number[]; taken: number; state: RunState } | null>(null);

  useEffect(() => {
    const image = new Image();
    image.src = "/logo.png";
    image.decoding = "async";
    logoRef.current = image;
  }, []);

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
    const paint = () => drawRun(ctx, run.state, logoRef.current, []);
    paint();
    const logo = logoRef.current;
    if (logo && !logo.complete) logo.addEventListener("load", paint, { once: true });

    if (phase !== "play") {
      return () => logo?.removeEventListener("load", paint);
    }

    let frame = 0;
    let last = performance.now();
    let acc = 0;
    let alive = true;
    let shown = { score: 0, left: 40, coins: 0 };
    const sparks: { x: number; y: number; life: number }[] = [];

    const jump = () => {
      if (!alive || !runRef.current) return;
      const state = runRef.current.state;
      if (!state.alive || state.t * 1000 >= RUN_MS) return;
      runRef.current.taps.push(Math.floor(state.t * 1000));
      haptic("light");
    };
    const onPointer = (event: PointerEvent) => {
      event.preventDefault();
      jump();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        jump();
      }
    };
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);

    const tick = (now: number) => {
      if (!alive) return;
      if (document.visibilityState !== "visible") {
        last = now;
        frame = requestAnimationFrame(tick);
        return;
      }
      acc += Math.min(100, now - last);
      last = now;
      const state = run.state;
      const coinsBefore = state.coins;
      while (acc >= STEP_MS && state.alive && state.t * 1000 < RUN_MS) {
        const time = state.t * 1000;
        let jumped = false;
        while (run.taken < run.taps.length && run.taps[run.taken] <= time + 0.6) {
          jumped = true;
          run.taken += 1;
        }
        stepRun(state, jumped);
        acc -= STEP_MS;
      }
      if (state.coins > coinsBefore) {
        sparks.push({ x: WORLD.playerX + WORLD.playerW * 0.5, y: state.y - 48, life: 1 });
        haptic("medium");
      }
      for (const spark of sparks) spark.life -= 0.08;
      while (sparks.length > 0 && sparks[0].life <= 0) sparks.shift();

      drawRun(ctx, state, logoRef.current, sparks);
      const left = Math.max(0, Math.ceil((RUN_MS - state.t * 1000) / 1000));
      if (shown.score !== state.score || shown.left !== left || shown.coins !== state.coins) {
        shown = { score: state.score, left, coins: state.coins };
        setHud(shown);
      }

      if (!state.alive || state.t * 1000 >= RUN_MS) {
        alive = false;
        setPhase("over");
        setBusy(true);
        finishRef.current(run.token, run.taps).then((done) => {
          setBusy(false);
          setResult(done);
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
      canvas.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  async function begin() {
    setBusy(true);
    setNote("");
    setResult(null);
    const started = await onStart();
    setBusy(false);
    if (!started.token || !started.seed) {
      setNote(started.error || "La partita non è partita. Riprova.");
      return;
    }
    runRef.current = { token: started.token, seed: started.seed, taps: [], taken: 0, state: createRun(started.seed) };
    setHud({ score: 0, left: 40, coins: 0 });
    setPhase("count");
  }

  const sheet = (
    <div className="run-sheet" role="dialog" aria-label="Salto di Guacha">
      <div className="run-panel">
        <div className="run-top">
          <div>
            <p className="kicker">Gioco</p>
            <h2>Salto di Guacha</h2>
          </div>
          <button className="run-close" type="button" onClick={onClose}>Chiudi</button>
        </div>

        {phase === "ready" || phase === "over" ? (
          <div className="run-ready">
            <AvocadoLogo className="logo-img run-logo" alt="Logo avocado di Guach a Mole" />
            {phase === "ready" ? (
              <>
                <p>Tocca lo schermo per far saltare Guacha. Prendi i Guac gialli e salta i buchi. Hai 40 secondi. Più vai avanti, più diventa difficile.</p>
                <p className="note">Record di oggi: {best}</p>
              </>
            ) : (
              <>
                <p className="run-score">{result?.score ?? hud.score}</p>
                <p>{result ? `${result.coins} ${result.coins === 1 ? "raccolto" : "raccolti"}` : "Partita finita"}</p>
                {result?.gained ? <p>Hai guadagnato {result.gained} Guac</p> : null}
                <p className="note">Record di oggi: {result?.best ?? best}</p>
              </>
            )}
            {note ? <p className="err">{note}</p> : null}
            {busy ? <p className="note">Salvo il punteggio…</p> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { void begin(); }}>
              {phase === "over" ? "Gioca ancora" : "Inizia"}
            </button>
          </div>
        ) : (
          <>
            <div className="run-hud">
              <span><b>{hud.score}</b> punti</span>
              <span><b>{hud.coins}</b> {hud.coins === 1 ? "raccolto" : "raccolti"}</span>
              <span><b>{hud.left}</b> s</span>
            </div>
            <div className="run-stage">
              <canvas ref={canvasRef} className="run-canvas" width={WORLD.width} height={WORLD.height} />
              {phase === "count" ? <div className="run-count">{count}</div> : null}
            </div>
            <p className="note run-hint">Tocca per saltare</p>
          </>
        )}
      </div>
    </div>
  );

  return createPortal(sheet, document.body);
}
