"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AvocadoCoin, AvocadoLogo } from "./Avocado";
import { LivingLogo } from "./LivingLogo";
import { HomeNote } from "./HomeNote";
import { AvocadoRun } from "./AvocadoRun";
import { CollectibleCard } from "./CollectibleCard";
import { WatchPlayer } from "./WatchPlayer";
import { formatCaptureDate } from "@/lib/card-piece";
import { blobToBase64, renderCardShare } from "@/lib/card-share";
import { CARD_SETS, CARDS, DECK_SIZE, FRUIT_CARDS, LINKS, SHOP, cardById, documentaryCount, ownedFrame, ownedInk } from "@/lib/data";
import { calmTap } from "@/lib/haptic";
import type { Card } from "@/lib/data";

type Player = {
  name: string;
  guac: number;
  streak: number;
  checkedInToday: boolean;
  prediction: string | null;
  cards: string[];
  watched: string[];
  captures: Record<string, { serial: string; capturedAt: string }>;
  cosmetics: string[];
  title: string | null;
  weekEarned: number;
  telegramLinked: boolean;
  telegramId: string | null;
  playerCode: string | null;
  playBest: number;
  playPaid: number;
  playCleared: number;
  playDoorCoins: number;
  dailyRunDone: boolean;
  equippedFrame: string | null;
  equippedInk: string | null;
  createdAt?: string;
  favoriteDeck?: string[];
};

type Tab = "home" | "gioca" | "carte" | "classifica" | "guac" | "pvp";
type PublicProfile = {
  id: string;
  name: string;
  title: string | null;
  createdAt: string;
  cards: number;
  deck: string[];
  photo?: string | null;
};
type PlayMode = "menu" | "run" | "predict";

function telegramInitData() {
  return (window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ?? "";
}

function copyTextNow(text: string) {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "0";
  field.style.width = "1px";
  field.style.height = "1px";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

function selectNode(node: HTMLElement | null) {
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

function toggleCard(current: Set<string>, id: string) {
  const next = new Set(current);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function bounceMascot(button: HTMLButtonElement, timer: { current: number }) {
  button.classList.remove("salta");
  void button.offsetWidth;
  button.classList.add("salta");
  window.clearTimeout(timer.current);
  timer.current = window.setTimeout(() => button.classList.remove("salta"), 700);
}

async function api(path: string, init?: RequestInit) {
  const initData = telegramInitData();
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "content-type": "application/json",
      ...(initData ? { "x-telegram-init-data": initData } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json();
  return { ok: res.ok, data };
}

export function GameApp() {
  const [bootDone, setBootDone] = useState(false);
  const [progress, setProgress] = useState(8);
  const [entered, setEntered] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [play, setPlay] = useState<PlayMode>("menu");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const mascotTimer = useRef(0);
  const [board, setBoard] = useState<{ id?: string; name: string; frame: string; ink?: string; week: number; photo?: string | null; sample?: boolean; you?: boolean }[]>([]);
  const [cardBoard, setCardBoard] = useState<{ id?: string; name: string; frame: string; ink?: string; cards: number; photo?: string | null; you?: boolean }[]>([]);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [showing, setShowing] = useState<Card | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [ledger, setLedger] = useState<{ amount: number; reason: string }[]>([]);
  const [shopOpen, setShopOpen] = useState(false);
  const [movesOpen, setMovesOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());
  const [shownCard, setShownCard] = useState<string | null>(null);
  const [deckFlipped, setDeckFlipped] = useState<Set<string>>(() => new Set());
  const [profileFlipped, setProfileFlipped] = useState<Set<string>>(() => new Set());
  const [watching, setWatching] = useState<Card | null>(null);
  const [reveal, setReveal] = useState<Card | null>(null);
  const [telegramOpen, setTelegramOpen] = useState(false);
  const watchToken = useRef("");
  const playback = useRef({ playing: false, position: 0 });
  const lastPlayhead = useRef(0);
  const bootDoneRef = useRef(false);
  bootDoneRef.current = bootDone;
  const [watchPercent, setWatchPercent] = useState(0);
  const [watchQuestions, setWatchQuestions] = useState<{ prompt: string; options: string[] }[] | null>(null);
  const [watchCheckpoint, setWatchCheckpoint] = useState<{ prompt: string; options: string[] } | null>(null);
  const [watchQuizPassed, setWatchQuizPassed] = useState(false);
  const [watchError, setWatchError] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoverInput, setRecoverInput] = useState("");
  const [race, setRace] = useState<{ builds: { id: string; name: string; score: number; fps: number }[]; label: string; live: boolean } | null>(null);
  const [owner, setOwner] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [maintenanceOn, setMaintenanceOn] = useState(false);
  const [maintenanceActive, setMaintenanceActive] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("Manutenzione in corso. Torna tra poco.");
  const [maintenanceDraft, setMaintenanceDraft] = useState("Manutenzione in corso. Torna tra poco.");
  const [creditCode, setCreditCode] = useState("");
  const [creditAmount, setCreditAmount] = useState("10");
  const [maintenanceProgress, setMaintenanceProgress] = useState(8);

  const frame = player ? ownedFrame(player.cosmetics, player.equippedFrame) : "";

  function flash(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  }

  function copyCode(text: string, node: HTMLElement | null) {
    if (!text) return;
    if (copyTextNow(text)) {
      flash("Codice copiato");
      return;
    }
    const clipboard = navigator.clipboard;
    if (clipboard?.writeText) {
      clipboard.writeText(text).then(() => flash("Codice copiato")).catch(() => {
        selectNode(node);
        flash("Codice selezionato. Tieni premuto e copia.");
      });
      return;
    }
    selectNode(node);
    flash("Codice selezionato. Tieni premuto e copia.");
  }

  async function boot(chosen: string) {
    setError("");
    const { data } = await api("/api/session", { method: "POST", body: JSON.stringify({ name: chosen }) });
    if (data.needsName) {
      setPlayer(null);
      return;
    }
    if (data.maintenance) {
      setMaintenanceOn(true);
      setOwner(false);
      if (typeof data.message === "string" && data.message) setMaintenanceMessage(data.message);
      setPlayer(null);
      return;
    }
    if (!data.player) {
      setError(data.error || "Non riesco ad entrare nella League");
      return;
    }
    setOwner(data.owner === true);
    setMaintenanceOn(false);
    setPlayer(data.player);
    localStorage.setItem("guacha-league-name", data.player.name);
    const state = await api("/api/state");
    if (state.data.maintenance) {
      setMaintenanceOn(true);
      setOwner(false);
      setPlayer(null);
      return;
    }
    if (state.data.player) setPlayer(state.data.player);
    if (state.data.ledger) setLedger(state.data.ledger);
    if (typeof state.data.owner === "boolean") setOwner(state.data.owner);
    setSaved(Boolean(state.data.player));
  }

  async function sync() {
    const state = await api("/api/state");
    if (!state.data.player) return;
    setPlayer(state.data.player);
    if (state.data.ledger) setLedger(state.data.ledger);
    setSaved(true);
  }

  useEffect(() => {
    const onTap = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("button, a")) return;
      calmTap();
    };
    const onKeyTap = (event: MouseEvent) => {
      if (event.detail !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("button, a")) return;
      calmTap();
    };
    window.addEventListener("pointerdown", onTap);
    window.addEventListener("click", onKeyTap);
    return () => {
      window.removeEventListener("pointerdown", onTap);
      window.removeEventListener("click", onKeyTap);
    };
  }, []);

  useEffect(() => {
    const start = () => {
      const tg = (window as unknown as { Telegram?: { WebApp?: { ready: () => void; expand: () => void; initData?: string } } }).Telegram?.WebApp;
      tg?.ready();
      tg?.expand();
      const telegramResult = new URLSearchParams(window.location.search).get("telegram");
      if (telegramResult === "errore") setError("Accesso Telegram non riuscito. Riprova.");
      if (telegramResult) window.history.replaceState({}, "", "/");
      boot("").finally(() => setBootDone(true));
    };
    if ((window as unknown as { Telegram?: unknown }).Telegram) {
      start();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-web-app.js";
    script.async = true;
    script.onload = start;
    script.onerror = start;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    let frame = 0;
    const started = performance.now();
    const minMs = 1800;
    const step = (now: number) => {
      const ratio = Math.min(1, (now - started) / minMs);
      const eased = 1 - (1 - ratio) ** 2;
      const next = !bootDoneRef.current
        ? Math.max(8, Math.round(Math.min(eased, 1) * 90))
        : ratio < 1
          ? Math.max(90, Math.round(90 + eased * 10))
          : 100;
      setProgress((current) => (current === next ? current : next));
      if (next < 100) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!bootDone || progress < 100) return;
    const timer = window.setTimeout(() => setEntered(true), 280);
    return () => window.clearTimeout(timer);
  }, [bootDone, progress]);

  useEffect(() => {
    let cancelled = false;
    const pull = () => {
      api("/api/maintenance").then(({ data }) => {
        if (cancelled) return;
        const nextOwner = data.owner === true;
        setOwner(nextOwner);
        if (typeof data.message === "string" && data.message) {
          setMaintenanceMessage(data.message);
          setMaintenanceDraft((current) => (ownerOpen ? current : data.message));
        }
        setMaintenanceActive(data.on === true);
        if (data.on && !nextOwner) {
          setMaintenanceOn(true);
          setPlayer(null);
          setOwnerOpen(false);
        } else {
          setMaintenanceOn(false);
        }
      }).catch(() => undefined);
    };
    pull();
    const timer = window.setInterval(pull, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ownerOpen]);

  useEffect(() => {
    if (!maintenanceOn || owner) return;
    const timer = window.setInterval(() => {
      setMaintenanceProgress((current) => (current >= 100 ? 8 : current + 4));
    }, 180);
    return () => window.clearInterval(timer);
  }, [maintenanceOn, owner]);

  useEffect(() => {
    if (!shownCard) return;
    const button = document.querySelector(`[data-card-show="${shownCard}"]`);
    button?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [shownCard]);

  useEffect(() => {
    if (tab !== "classifica") return;
    api("/api/leaderboard").then(({ data }) => {
      const live = (data.live ?? []) as { id?: string; name: string; frame: string; week: number; photo?: string | null; you?: boolean }[];
      const collection = (data.collection ?? []) as { id?: string; name: string; frame: string; cards: number; photo?: string | null; you?: boolean }[];
      setBoard([...live].sort((a, b) => b.week - a.week));
      setCardBoard([...collection].sort((a, b) => b.cards - a.cards || a.name.localeCompare(b.name)));
    });
  }, [tab, player?.weekEarned]);

  useEffect(() => {
    if (!player) return;
    const tick = () => {
      if (document.visibilityState === "visible") sync().catch(() => setSaved(false));
    };
    const timer = window.setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [player?.name]);

  useEffect(() => {
    if (!watching) return;
    let cancelled = false;
    const pull = () => {
      const token = watchToken.current;
      if (!token) return;
      const { playing, position } = playback.current;
      const advanced = position > lastPlayhead.current + 0.4;
      if (document.visibilityState !== "visible" || !playing || !advanced) return;
      lastPlayhead.current = position;
      api("/api/watch", { method: "POST", body: JSON.stringify({ cardId: watching.id, sync: true, token, position }) }).then(async ({ data }) => {
        if (cancelled) return;
        if (typeof data.watchedSeconds === "number" && typeof data.needed === "number" && data.needed > 0) {
          setWatchPercent((data.watchedSeconds / data.needed) * 100);
        }
        if (data.complete && Array.isArray(data.questions)) {
          setWatchQuestions((current) => current ?? data.questions);
        }
        if (data.checkpoint && typeof data.checkpoint.prompt === "string") setWatchCheckpoint(data.checkpoint);
        else if (!data.checkpoint) setWatchCheckpoint(null);
        if (data.complete && data.quizPassed) setWatchQuizPassed(true);
      }).catch(() => undefined);
    };
    pull();
    const timer = window.setInterval(pull, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [watching]);

  useEffect(() => {
    if (play !== "predict") return;
    let cancelled = false;
    api("/api/portwatch").then(({ data }) => {
      if (cancelled || !Array.isArray(data.builds)) return;
      setRace({ builds: data.builds, label: String(data.label ?? ""), live: data.live === true });
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [play]);

  const owned = useMemo(() => new Set(player?.cards ?? []), [player]);

  if (maintenanceOn && !owner) {
    return (
      <main className="boot" aria-busy="true" aria-live="polite">
        <AvocadoLogo className="logo-img boot-logo" alt="" />
        <h1>Guach a Mole</h1>
        <div className="boot-track" role="progressbar" aria-valuenow={maintenanceProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Manutenzione">
          <span style={{ width: `${maintenanceProgress}%` }} />
        </div>
        <p>{maintenanceMessage}</p>
      </main>
    );
  }

  if (!entered) {
    return (
      <main className="boot" aria-busy="true" aria-live="polite">
        <AvocadoLogo className="logo-img boot-logo" alt="" />
        <h1>Guach a Mole</h1>
        <div className="boot-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Caricamento">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p>Caricamento {progress}%</p>
      </main>
    );
  }

  if (!player) {
    return (
      <main className="name-gate">
        <section className="panel">
          <AvocadoLogo className="logo-img gate-logo" alt="Logo avocado di Guach a Mole" />
          <h2>Guach a Mole</h2>
          <p className="muted">Accedi con Telegram</p>
          {error ? <p className="err">{error}</p> : null}
          <TelegramConnect onLinked={() => { void boot(""); }} />
        </section>
      </main>
    );
  }

  async function act(path: string, body?: unknown) {
    setError("");
    const { data } = await api(path, { method: "POST", body: JSON.stringify(body ?? {}) });
    if (data.player) setPlayer(data.player);
    if (data.error) setError(data.error);
    const state = await api("/api/state");
    if (state.data.player) setPlayer(state.data.player);
    if (state.data.ledger) setLedger(state.data.ledger);
    setSaved(Boolean(state.data.player));
    return data;
  }

  async function saveFavorite(cards: string[]) {
    const data = await act("/api/deck", { cards });
    if (!data.error) flash("Deck salvato");
  }

  async function toggleDeck(cardId: string) {
    const current = player?.favoriteDeck ?? [];
    if (current.includes(cardId)) {
      await saveFavorite(current.filter((item) => item !== cardId));
      return;
    }
    if (current.length >= DECK_SIZE) {
      setError("Il deck ha 3 carte");
      return;
    }
    await saveFavorite([...current, cardId]);
  }

  async function openProfile(id: string) {
    setError("");
    const { ok, data } = await api(`/api/profile/${encodeURIComponent(id)}`);
    if (!ok || !data.profile) {
      setError(typeof data.error === "string" ? data.error : "Profilo non trovato");
      return;
    }
    setProfileFlipped(new Set());
    setProfile(data.profile as PublicProfile);
  }

  return (
    <main className={`app${watching ? " watching" : ""}`}>
      <header className="top">
        <div className="brand"><AvocadoLogo className="logo-img coin" alt="" /> Guach a Mole</div>
        <button className="guac-pill" type="button" onClick={() => setTab("guac")}>
          <AvocadoCoin />
          {player.guac} Guac
        </button>
      </header>

      <div className="page" hidden={tab !== "home"}>
          <section className="hero">
            <button
              className="mascot"
              type="button"
              aria-label="Tocca Guacha"
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                bounceMascot(event.currentTarget, mascotTimer);
              }}
              onClick={(event) => {
                if (event.detail !== 0) return;
                bounceMascot(event.currentTarget, mascotTimer);
              }}
            >
              <LivingLogo />
            </button>
            <HomeNote name={player.name} />
          </section>

          <section className={`panel ${frame}`}>
            <p className="kicker">Oggi</p>
            <h2>Guac del giorno</h2>
            <div className="stat-row">
              <span><b>{player.streak}</b> giorni di serie</span>
              <span><b>{player.weekEarned}</b> Guac in settimana</span>
            </div>
            <button
              className="btn"
              type="button"
              disabled={player.checkedInToday}
              onClick={async () => {
                const data = await act("/api/checkin");
                if (data.gained) flash(`+${data.gained} Guac`);
              }}
            >
              {player.checkedInToday ? "Guac di oggi già presi" : "Ritira i Guac di oggi"}
            </button>
          </section>

          <section className="panel">
            <p className="kicker">Scorciatoie</p>
            <h2>Cosa fare</h2>
            <div className="grid2">
              <button className="tile" type="button" onClick={() => { setTab("gioca"); setPlay("run"); setError(""); }}>
                <b>Salto di Guacha</b>
                <span>{(player.playCleared ?? 0) > 0 ? `Stanze ${player.playCleared}/100` : "Dieci mondi, cento stanze"}</span>
              </button>
              <button className="tile" type="button" onClick={() => { setTab("gioca"); setPlay("predict"); setError(""); }}>
                <b>Pronostico</b>
                <span>{player.prediction ? "Pick salvato" : "Chi sarà in testa oggi?"}</span>
              </button>
              <button className="tile" type="button" onClick={() => setTab("carte")}>
                <b>Carte</b>
                <span>{documentaryCount(player.cards)}/{CARDS.length} documentari</span>
              </button>
            </div>
          </section>
      </div>

      {tab === "gioca" ? (
        <section className="panel page">
          {play === "menu" ? (
            <>
              <p className="kicker">Ogni giorno</p>
              <h2>Gioca</h2>
              <div className="play-list">
                <button className="play-card featured" type="button" onClick={() => { setPlay("run"); setError(""); }}>
                  <AvocadoLogo className="logo-img play-logo" alt="" />
                  <span>
                    <b>Salto di Guacha</b>
                    <span>{player.playCleared}/100</span>
                  </span>
                </button>
                <button className="play-card" type="button" onClick={() => setPlay("predict")}>
                  <b>Pronostico del giorno</b>
                  <span>{player.prediction ? "Pick salvato" : "Chi sarà in testa oggi?"}</span>
                </button>
              </div>
            </>
          ) : null}

          {play === "predict" ? (
            <>
              <p className="kicker">Oggi</p>
              <h2>Pronostico</h2>
              <p className="muted">{race ? "Scegli chi sarà in testa. Se indovini, 8 Guac." : "Carico…"}</p>
              {(race?.builds ?? []).map((b) => (
                <button
                  key={b.id}
                  className={`choice ${player.prediction === b.id || (player.prediction === "penguin" && b.id === "pengvin") ? "on" : ""}`}
                  type="button"
                  disabled={Boolean(player.prediction)}
                  onClick={async () => {
                    const data = await act("/api/predict", { buildId: b.id });
                    if (!data.error) flash("Pronostico salvato");
                  }}
                >
                  {b.name} · {b.score}% · {b.fps} fps
                </button>
              ))}
              <p className="note">
                Fonte: <a href={LINKS.portwatch} target="_blank" rel="noreferrer">PortWatch VI</a>
              </p>
              <button className="btn ghost back" type="button" onClick={() => setPlay("menu")}>Torna ai giochi</button>
            </>
          ) : null}
          {error ? <p className="err">{error}</p> : null}
        </section>
      ) : null}

      {tab === "carte" ? (
        <section className="page">
          <div className="page-head">
            <div>
              <p className="kicker">Documentari</p>
              <h2>Collezione</h2>
            </div>
            <b className="count">{documentaryCount(player.cards)}/{CARDS.length}</b>
          </div>
          <div className="deck-box" aria-label="Deck preferito">
            {Array.from({ length: DECK_SIZE }, (_, index) => {
              const id = (player.favoriteDeck ?? [])[index];
              const card = id ? cardById(id) : undefined;
              return (
                card ? (
                  <CollectibleCard
                    key={`deck-${card.id}`}
                    card={card}
                    owned
                    flipped={deckFlipped.has(card.id)}
                    capture={player.captures?.[card.id]}
                    onFlip={() => setDeckFlipped((current) => toggleCard(current, card.id))}
                  />
                ) : (
                  <div key={`deck-${index}`} className="deck-slot">Deck</div>
                )
              );
            })}
          </div>
          <div className="card-sets">
            {CARD_SETS.map((set) => {
              const have = set.cards.filter((id) => owned.has(id)).length;
              const done = have === set.cards.length;
              return (
                <p key={set.id} className={done ? "set-done" : ""}>
                  <b>{set.title}</b>
                  <span>{have}/{set.cards.length}{done ? " · titolo ottenuto" : ""}</span>
                </p>
              );
            })}
            <p className={documentaryCount(player.cards) >= CARDS.length ? "set-done" : ""}>
              <b>Album completo</b>
              <span>{documentaryCount(player.cards)}/{CARDS.length}{documentaryCount(player.cards) >= CARDS.length ? " · bordo e titolo" : " · bordo in classifica"}</span>
            </p>
            <p className={FRUIT_CARDS.every((card) => owned.has(card.id)) ? "set-done" : ""}>
              <b>Frutti dei mondi</b>
              <span>{FRUIT_CARDS.filter((card) => owned.has(card.id)).length}/{FRUIT_CARDS.length}</span>
            </p>
          </div>
          <div className="cards">
            {CARDS.map((card) => {
              const have = owned.has(card.id);
              return (
                <div className="card-slot" key={card.id}>
                <CollectibleCard
                  card={card}
                  owned={have}
                  flipped={flipped.has(card.id)}
                  capture={player.captures?.[card.id]}
                  onFlip={() => {
                    if (have) {
                      setFlipped((current) => toggleCard(current, card.id));
                      setShownCard(flipped.has(card.id) ? null : card.id);
                      return;
                    }
                    setWatching(card);
                    setWatchPercent(0);
                    setWatchQuestions(null);
                    setWatchCheckpoint(null);
                    setWatchQuizPassed(false);
                    setWatchError("");
                    watchToken.current = "";
                    playback.current = { playing: false, position: 0 };
                    lastPlayhead.current = 0;
                    api("/api/watch", { method: "POST", body: JSON.stringify({ cardId: card.id }) })
                      .then(({ data }) => {
                        if (typeof data.token === "string") watchToken.current = data.token;
                        else if (typeof data.error === "string") setError(data.error);
                        if (typeof data.watchedSeconds === "number" && typeof data.needed === "number" && data.needed > 0) {
                          setWatchPercent((data.watchedSeconds / data.needed) * 100);
                        }
                        if (data.complete && Array.isArray(data.questions)) setWatchQuestions(data.questions);
                        if (data.checkpoint && typeof data.checkpoint.prompt === "string") setWatchCheckpoint(data.checkpoint);
                        if (data.complete && data.quizPassed) setWatchQuizPassed(true);
                      })
                      .catch(() => setError("Il video non si è aperto. Riprova."));
                  }}
                />
                {have && flipped.has(card.id) ? (
                  <button className="btn card-show" data-card-show={card.id} type="button" onClick={() => setShowing(card)}>
                    Mostra la carta
                  </button>
                ) : null}
                {have ? (
                  <button className="btn ghost card-deck" type="button" onClick={() => { void toggleDeck(card.id); }}>
                    {(player.favoriteDeck ?? []).includes(card.id) ? "Nel deck" : "Deck"}
                  </button>
                ) : null}
                </div>
              );
            })}
          </div>
          <div className="page-head fruit-head">
            <div>
              <p className="kicker">Mondi</p>
              <h2>Frutti della porta</h2>
            </div>
            <b className="count">{FRUIT_CARDS.filter((card) => owned.has(card.id)).length}/{FRUIT_CARDS.length}</b>
          </div>
          <div className="cards">
            {FRUIT_CARDS.map((card) => {
              const have = owned.has(card.id);
              return (
                <div className="card-slot" key={card.id}>
                  <CollectibleCard
                    card={card}
                    owned={have}
                    flipped={flipped.has(card.id)}
                    capture={player.captures?.[card.id]}
                    onFlip={() => {
                      if (have) {
                        setFlipped((current) => toggleCard(current, card.id));
                        setShownCard(flipped.has(card.id) ? null : card.id);
                        return;
                      }
                      setError("Questa carta esce quando finisci i 10 mondi.");
                    }}
                  />
                  {have && flipped.has(card.id) ? (
                    <button className="btn card-show" data-card-show={card.id} type="button" onClick={() => setShowing(card)}>
                      Mostra la carta
                    </button>
                  ) : null}
                  {have ? (
                    <button className="btn ghost card-deck" type="button" onClick={() => { void toggleDeck(card.id); }}>
                      {(player.favoriteDeck ?? []).includes(card.id) ? "Nel deck" : "Deck"}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
          {error ? <p className="err">{error}</p> : null}
        </section>
      ) : null}

      {watching ? (
        <WatchPlayer
          card={watching}
          percent={watchPercent}
          questions={watchQuestions}
          checkpoint={watchCheckpoint}
          quizPassed={watchQuizPassed}
          onCheckpoint={(answer) => {
            setWatchError("");
            const token = watchToken.current;
            api("/api/watch", { method: "POST", body: JSON.stringify({ cardId: watching.id, token, checkpoint: true, answer }) })
              .then(({ data }) => {
                if (data.error) {
                  setWatchError(data.error);
                  return;
                }
                if (data.checkpointPassed) setWatchCheckpoint(null);
              })
              .catch(() => setWatchError("La risposta non è arrivata. Riprova."));
          }}
          error={watchError}
          onPick={() => setWatchError("")}
          onPlayback={(sample) => {
            playback.current = sample;
          }}
          onAnswer={(answers) => {
            setWatchError("");
            const token = watchToken.current;
            api("/api/unlock", { method: "POST", body: JSON.stringify({ cardId: watching.id, answers, token }) })
              .then(({ data }) => {
                if (data.player) setPlayer(data.player);
                if (data.error) {
                  setWatchError(data.error);
                  return;
                }
                const cardId = watching.id;
                watchToken.current = "";
                setWatchQuestions(null);
                setWatchCheckpoint(null);
                setWatchQuizPassed(false);
                setReveal(watching);
                setWatching(null);
                setFlipped((current) => new Set(current).add(watching.id));
                setShownCard(watching.id);
                if (token) {
                  api("/api/watch", { method: "POST", body: JSON.stringify({ cardId, token, stop: true }) }).catch(() => undefined);
                }
              })
              .catch(() => setWatchError("La carta non si è sbloccata. Riprova."));
          }}
          onClose={() => {
            const token = watchToken.current;
            const cardId = watching.id;
            watchToken.current = "";
            setWatchQuestions(null);
            setWatchCheckpoint(null);
            setWatchQuizPassed(false);
            setWatchError("");
            setWatching(null);
            if (token) {
              api("/api/watch", { method: "POST", body: JSON.stringify({ cardId, token, stop: true }) }).catch(() => undefined);
            }
          }}
        />
      ) : null}

      {reveal ? (
        <div className="watch-sheet">
          <div className="watch-panel reveal-panel">
            <h2>Carta ottenuta</h2>
            <CollectibleCard card={reveal} owned flipped capture={player.captures?.[reveal.id]} onFlip={() => undefined} />
            <button className="btn" type="button" onClick={() => { setShowing(reveal); setReveal(null); }}>Mostra la carta</button>
            <button className="btn ghost" type="button" onClick={() => setReveal(null)}>Mettila in collezione</button>
          </div>
        </div>
      ) : null}

      {showing ? (
        <div className="watch-sheet">
          <div className="watch-panel showcase-panel">
            <p className="kicker">La tua carta</p>
            <h2>{showing.title}</h2>
            <CollectibleCard
              card={showing}
              owned
              flipped
              showcase
              capture={player.captures?.[showing.id]}
              onFlip={() => undefined}
            />
            <p className="showcase-lore">{showing.lore}</p>
            <p className="showcase-meta">
              ATK {showing.atk} · DEF {showing.def}
              {player.captures?.[showing.id]
                ? ` · #${player.captures[showing.id].serial} · Catturata il ${formatCaptureDate(player.captures[showing.id].capturedAt)}`
                : ""}
            </p>
            <button
              className="btn"
              type="button"
              disabled={shareBusy}
              onClick={() => {
                if (!player || shareBusy) return;
                setShareBusy(true);
                void renderCardShare(showing, player.captures?.[showing.id])
                  .then(async ({ image: blob, thumb }) => {
                    const tg = (window as unknown as {
                      Telegram?: { WebApp?: { initData?: string; shareMessage?: (id: string) => void } };
                    }).Telegram?.WebApp;
                    if (tg?.initData && tg.shareMessage) {
                      const image = await blobToBase64(blob);
                      const preview = await blobToBase64(thumb);
                      const { data } = await api("/api/share", {
                        method: "POST",
                        body: JSON.stringify({ cardId: showing.id, image, thumb: preview }),
                      });
                      if (typeof data.messageId !== "string") {
                        flash(typeof data.error === "string" ? data.error : "Condivisione non riuscita");
                        return;
                      }
                      tg.shareMessage(data.messageId);
                      return;
                    }
                    const file = new File([blob], `guacha-${showing.id}.jpg`, { type: "image/jpeg" });
                    if (navigator.canShare?.({ files: [file] })) {
                      await navigator.share({ files: [file], title: showing.title });
                      return;
                    }
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `guacha-${showing.id}.jpg`;
                    link.click();
                    URL.revokeObjectURL(url);
                    flash("Immagine della carta salvata");
                  })
                  .catch(() => flash("Non riesco a preparare la carta"))
                  .finally(() => setShareBusy(false));
              }}
            >
              {shareBusy ? "Preparo la carta…" : "Condividi"}
            </button>
            <button className="btn ghost" type="button" onClick={() => setShowing(null)}>Chiudi</button>
          </div>
        </div>
      ) : null}

      {tab === "classifica" ? (
        <div className="page">
          <section className="panel">
            <p className="kicker">Questa settimana</p>
            <h2>Avocadi</h2>
            {board.length === 0 ? <p className="muted">Nessuno ancora</p> : null}
            <div className="board">
              {board.map((row, i) => (
                <button className={`board-row pick ${i < 3 ? "top" : ""} ${row.you ? "you" : ""} ${row.frame ? `frame-${row.frame}` : ""}`} key={`week-${row.id ?? row.name}-${i}`} type="button" onClick={() => { if (row.id) void openProfile(row.id); }}>
                  <span className="rank">{i + 1}</span>
                  <BoardPhoto photo={row.photo} />
                  <span className={`board-name ${row.ink ? `ink-${row.ink}` : ""}`}>
                    {row.name}
                    {row.you ? " · tu" : ""}
                  </span>
                  <b>{row.week}</b>
                </button>
              ))}
            </div>
          </section>
          <section className="panel">
            <p className="kicker">Collezione</p>
            <h2>Carte</h2>
            {cardBoard.length === 0 ? <p className="muted">Nessuno ancora</p> : null}
            <div className="board">
              {cardBoard.map((row, i) => (
                <button className={`board-row pick ${i < 3 ? "top" : ""} ${row.you ? "you" : ""} ${row.frame ? `frame-${row.frame}` : ""}`} key={`cards-${row.id ?? row.name}-${i}`} type="button" onClick={() => { if (row.id) void openProfile(row.id); }}>
                  <span className="rank">{i + 1}</span>
                  <BoardPhoto photo={row.photo} />
                  <span className={`board-name ${row.ink ? `ink-${row.ink}` : ""}`}>
                    {row.name}
                    {row.you ? " · tu" : ""}
                  </span>
                  <b>{row.cards}</b>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "pvp" ? (
        <div className="page">
          <section className="panel pvp-lock">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 10V8a4 4 0 0 1 8 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h4V8a2 2 0 0 0-4 0z" />
            </svg>
            <h2>PVP</h2>
          </section>
        </div>
      ) : null}

      {tab === "guac" ? (
        <div className="page">
          <section className="panel wallet">
            {owner ? (
              <button className="owner-chip" type="button" onClick={() => setOwnerOpen(true)}>
                Gestione
              </button>
            ) : null}
            <div className="wallet-top">
              <div>
                <small>Portafoglio</small>
                <b>{player.name}</b>
                {player.title ? <small className="player-title">{player.title}</small> : null}
              </div>
              <button className="tg-chip" type="button" onClick={() => setTelegramOpen(true)}>
                {player.telegramLinked ? "Telegram collegato" : "Collega Telegram"}
              </button>
            </div>
            <div className="wallet-hero">
              <button
                className="wallet-avo"
                type="button"
                aria-label="Tocca Guacha"
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  bounceMascot(event.currentTarget, mascotTimer);
                }}
                onClick={(event) => {
                  if (event.detail !== 0) return;
                  bounceMascot(event.currentTarget, mascotTimer);
                }}
              >
                <span className="mascot-face">
                  <AvocadoLogo className="logo-img" alt="" />
                </span>
              </button>
              <div className="big">{player.guac}</div>
            </div>
            {player.playerCode ? (
              <div className="player-code">
                <p className="kicker">Codice giocatore</p>
                <p className="big-code">{player.playerCode}</p>
                <button
                  className="btn ghost"
                  type="button"
                  onClick={(event) => {
                    const code = event.currentTarget.parentElement?.querySelector(".big-code");
                    copyCode(player.playerCode ?? "", code instanceof HTMLElement ? code : null);
                  }}
                >
                  Copia il codice
                </button>
              </div>
            ) : null}
          </section>
          <section className="panel">
            <p className="kicker">Profilo</p>
            <h2>Codice di recupero</h2>
            {recoveryCode ? <p className="big-code">{recoveryCode}</p> : null}
            <button
              className="btn"
              type="button"
              onClick={async () => {
                const data = await act("/api/recovery");
                if (typeof data.recoveryCode === "string") setRecoveryCode(data.recoveryCode);
              }}
            >
              {recoveryCode ? "Crea un codice nuovo" : "Crea il codice di recupero"}
            </button>
            {recoveryCode ? (
              <button
                className="btn ghost back"
                type="button"
                onClick={(event) => {
                  const code = event.currentTarget.parentElement?.querySelector(".big-code");
                  copyCode(recoveryCode, code instanceof HTMLElement ? code : null);
                }}
              >
                Copia
              </button>
            ) : null}
            <input
              type="text"
              value={recoverInput}
              autoComplete="off"
              spellCheck={false}
              placeholder="Incolla un codice"
              onChange={(event) => setRecoverInput(event.target.value)}
            />
            <button
              className="btn ghost"
              type="button"
              disabled={recoverInput.trim().length < 8}
              onClick={async () => {
                const data = await act("/api/recover", { code: recoverInput });
                if (!data.error) {
                  setRecoverInput("");
                  setRecoveryCode("");
                  flash("Profilo recuperato");
                }
              }}
            >
              Recupera profilo
            </button>
          </section>
          <section className="panel">
            <button className="fold-head" type="button" aria-expanded={shopOpen} onClick={() => setShopOpen((open) => !open)}>
              <span>
                <p className="kicker">Spendi Guac</p>
                <h2>Bottega</h2>
              </span>
              <span>{shopOpen ? "Nascondi" : "Apri"}</span>
            </button>
            {shopOpen ? <>
            {player.cosmetics.includes("frame-album") ? (
              <div className="row">
                <span>
                  <b>Bordo album</b>
                </span>
                <button
                  className="btn shop-buy"
                  type="button"
                  disabled={player.equippedFrame === "frame-album" || (!player.equippedFrame && ownedFrame(player.cosmetics) === "album")}
                  onClick={async () => {
                    const data = await act("/api/shop", { action: "equip", itemId: "frame-album" });
                    if (!data.error) flash("Bordo album in uso");
                  }}
                >
                  {player.equippedFrame === "frame-album" || (!player.equippedFrame && ownedFrame(player.cosmetics) === "album") ? "In uso" : "Usa"}
                </button>
              </div>
            ) : null}
            {SHOP.map((item) => {
              const owned = player.cosmetics.includes(item.id);
              const active = item.kind === "frame"
                ? (player.equippedFrame ? player.equippedFrame === item.id : ownedFrame(player.cosmetics) === item.id.slice("frame-".length))
                : (player.equippedInk ? player.equippedInk === item.id : ownedInk(player.cosmetics) === item.id.slice("ink-".length));
              return (
              <div className="row" key={item.id}>
                <span>
                  <b>{item.name}</b>
                </span>
                <button
                  className="btn shop-buy"
                  type="button"
                  disabled={owned && active}
                  onClick={async () => {
                    const data = await act("/api/shop", owned ? { action: "equip", itemId: item.id } : { itemId: item.id });
                    if (!data.error) flash(owned ? `In uso: ${item.name}` : `Preso: ${item.name}`);
                  }}
                >
                  {owned ? (active ? "In uso" : "Usa") : `${item.cost}`}
                </button>
              </div>
              );
            })}
            </> : null}
          </section>
          <section className="panel">
            <button className="fold-head" type="button" aria-expanded={movesOpen} onClick={() => setMovesOpen((open) => !open)}>
              <span>
                <p className="kicker">Storico</p>
                <h2>Movimenti</h2>
              </span>
              <span>{movesOpen ? "Nascondi" : "Apri"}</span>
            </button>
            {movesOpen ? <>
            {ledger.length === 0 ? <p className="muted">Ancora nessun movimento.</p> : null}
            {ledger.map((row, i) => (
              <div className="row" key={`${row.reason}-${i}`}>
                <span>{row.reason}</span>
                <b className={row.amount > 0 ? "plus" : ""}>{row.amount > 0 ? `+${row.amount}` : row.amount}</b>
              </div>
            ))}
            </> : null}
          </section>
        </div>
      ) : null}

      {ownerOpen && owner ? (
        <div className="watch-sheet" role="dialog" aria-modal="true" aria-labelledby="owner-title">
          <div className="watch-panel telegram-popup owner-panel">
            <p className="kicker">Solo tu</p>
            <h2 id="owner-title">Gestione</h2>
            <label className="owner-label" htmlFor="credit-code">Codice giocatore</label>
            <input
              id="credit-code"
              type="text"
              value={creditCode}
              autoComplete="off"
              spellCheck={false}
              placeholder="GM-XXXX-XXXX"
              onChange={(event) => setCreditCode(event.target.value)}
            />
            <label className="owner-label" htmlFor="credit-amount">Guac</label>
            <input
              id="credit-amount"
              type="text"
              inputMode="numeric"
              value={creditAmount}
              onChange={(event) => setCreditAmount(event.target.value)}
            />
            <button
              className="btn"
              type="button"
              onClick={async () => {
                const data = await act("/api/owner", { action: "credit", code: creditCode, amount: Number(creditAmount) });
                if (!data.error) flash(`Accreditati ${data.credited} Guac a ${data.name}`);
              }}
            >
              Accredita
            </button>
            <button
              className="btn ghost back"
              type="button"
              onClick={async () => {
                const data = await act("/api/owner", { action: "credit", code: "me", amount: Number(creditAmount) });
                if (!data.error) flash(`Accreditati ${data.credited} Guac a te`);
              }}
            >
              Accredita a me
            </button>
            <button
              className="btn ghost back"
              type="button"
              onClick={async () => {
                const data = await api("/api/owner", { method: "POST", body: JSON.stringify({ action: "maintenance", on: !maintenanceActive }) });
                if (data.data.error) setError(data.data.error);
                else {
                  setMaintenanceActive(data.data.on === true);
                  if (!data.data.on) setMaintenanceOn(false);
                  flash(data.data.on ? "Manutenzione attiva" : "Manutenzione spenta");
                }
              }}
            >
              {maintenanceActive ? "Spegni manutenzione" : "Vai in manutenzione"}
            </button>
            <label className="owner-label" htmlFor="maintenance-text">Testo di manutenzione</label>
            <input
              id="maintenance-text"
              type="text"
              value={maintenanceDraft}
              maxLength={160}
              onChange={(event) => setMaintenanceDraft(event.target.value)}
            />
            <button
              className="btn ghost back"
              type="button"
              onClick={async () => {
                const data = await api("/api/owner", { method: "POST", body: JSON.stringify({ action: "message", message: maintenanceDraft }) });
                if (data.data.error) setError(data.data.error);
                else {
                  if (typeof data.data.message === "string") setMaintenanceMessage(data.data.message);
                  flash("Testo salvato");
                }
              }}
            >
              Salva il testo
            </button>
            {error ? <p className="err">{error}</p> : null}
            <button className="btn ghost back" type="button" onClick={() => setOwnerOpen(false)}>Chiudi</button>
          </div>
        </div>
      ) : null}

      {profile ? (
        <div className="watch-sheet" role="dialog" aria-modal="true" aria-labelledby="profile-title">
          <div className="watch-panel profile-card">
            <BoardPhoto photo={profile.photo} />
            <h2 id="profile-title">{profile.name}</h2>
            {profile.title ? <p className="muted">{profile.title}</p> : null}
            <p className="muted">Dal {formatCaptureDate(profile.createdAt)}</p>
            <div className="deck-row">
              {Array.from({ length: DECK_SIZE }, (_, index) => {
                const card = profile.deck[index] ? cardById(profile.deck[index]) : undefined;
                return (
                  card ? (
                    <CollectibleCard
                      key={`profile-deck-${card.id}`}
                      card={card}
                      owned
                      flipped={profileFlipped.has(card.id)}
                      onFlip={() => setProfileFlipped((current) => toggleCard(current, card.id))}
                    />
                  ) : (
                    <div key={`profile-deck-${index}`} className="deck-slot">Deck</div>
                  )
                );
              })}
            </div>
            <button className="btn ghost" type="button" onClick={() => setProfile(null)}>Chiudi</button>
          </div>
        </div>
      ) : null}

      {telegramOpen ? (
        <div className="watch-sheet" role="dialog" aria-modal="true" aria-labelledby="telegram-title">
          <div className="watch-panel telegram-popup">
            <p className="kicker">Profilo</p>
            <h2 id="telegram-title">Telegram</h2>
            {player.telegramLinked ? (
              <>
                <button
                  className="btn ghost"
                  type="button"
                  onClick={async () => {
                    const data = await act("/api/telegram-unlink");
                    if (!data.error) {
                      flash("Telegram scollegato");
                    }
                  }}
                >
                  Scollega
                </button>
              </>
            ) : (
              <>
                <TelegramConnect
                  onLinked={(linked) => {
                    setPlayer(linked);
                    setTelegramOpen(false);
                    flash("Telegram collegato");
                  }}
                />
              </>
            )}
            <button className="btn ghost back" type="button" onClick={() => setTelegramOpen(false)}>Chiudi</button>
          </div>
        </div>
      ) : null}

      {play === "run" ? (
        <AvocadoRun
          best={player.playBest}
          cleared={player.playCleared ?? 0}
          doorCoins={player.playDoorCoins ?? 0}
          guac={player.guac}
          dailyDone={Boolean(player.dailyRunDone)}
          onClose={() => setPlay("menu")}
          onStart={async (room) => {
            const { data } = await api("/api/run", { method: "POST", body: JSON.stringify({ action: "start", room }) });
            if (data.player) setPlayer(data.player);
            if (!data.error && Number(data.paid) > 0) flash(`-${data.paid} Guac`);
            return data;
          }}
          onFinish={async (token, inputs) => {
            const data = await act("/api/run", { action: "finish", token, inputs });
            if (!data.error && data.gained) flash(`+${data.gained} Guac`);
            if (!data.error && data.lost) flash(`-${data.lost} Guac`);
            return {
              score: Number(data.score ?? 0),
              gained: Number(data.gained ?? 0),
              lost: Number(data.lost ?? 0),
              best: Number(data.best ?? player.playBest),
              coins: Number(data.coins ?? 0),
              won: data.won === true,
              cleared: Number(data.cleared ?? player.playCleared ?? 0),
              doorCoins: Number(data.doorCoins ?? player.playDoorCoins ?? 0),
              doorOpened: data.doorOpened === true,
              fruitCard: typeof data.fruitCard === "string" ? data.fruitCard : null,
              worldsReset: data.worldsReset === true,
              error: typeof data.error === "string" ? data.error : undefined,
            };
          }}
        />
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}

      <nav className="nav" aria-label="Sezioni">
        {([
          ["home", "Home"],
          ["gioca", "Gioca"],
          ["carte", "Carte"],
          ["classifica", "Classifica"],
          ["pvp", "PVP"],
          ["guac", "Guac"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={`${tab === id ? "on" : ""} ${id === "pvp" ? "locked" : ""}`} type="button" onClick={() => { setTab(id); setError(""); if (id === "gioca") setPlay("menu"); setTelegramOpen(false); setProfile(null); }}>
            {id === "pvp" ? (
              <span className="nav-lock">
                <span className="nav-cards" aria-hidden="true"><i /><i /><i /></span>
                <svg className="lock" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 10V8a4 4 0 0 1 8 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h4V8a2 2 0 0 0-4 0z" />
                </svg>
              </span>
            ) : <NavIcon id={id} />}
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}

function NavIcon({ id }: { id: Tab }) {
  if (id === "guac") return <AvocadoCoin className="nav-coin" />;
  const paths: Record<Exclude<Tab, "guac">, string> = {
    home: "M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z",
    gioca: "M8 6.5v11l9-5.5z",
    carte: "M7 5h9a2 2 0 0 1 2 2v12H9a2 2 0 0 1-2-2zm-2 3h1v11a1 1 0 0 0 1 1h9v1H7a2 2 0 0 1-2-2z",
    classifica: "M8 20V10h3v10zm5 0V4h3v16zM3 20v-6h3v6z",
    pvp: "M4 7h7v3H8v7H4zm9 0h7v10h-4v-7h-3z",
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[id]} />
    </svg>
  );
}

function TelegramConnect({ onLinked }: { onLinked: (player: Player) => void }) {
  const [insideTelegram, setInsideTelegram] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setInsideTelegram(Boolean(telegramInitData()));
  }, []);

  if (insideTelegram) {
    return (
      <div>
        <button
          className="btn"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setNote("");
            const linked = await api("/api/telegram-relink", { method: "POST", body: "{}" });
            if (linked.data.player) {
              setBusy(false);
              onLinked(linked.data.player);
              return;
            }
            const opened = await api("/api/session", { method: "POST", body: JSON.stringify({ name: "" }) });
            setBusy(false);
            if (!opened.data.player) {
              setNote(linked.data.error || opened.data.error || "Non riesco a collegare Telegram.");
              return;
            }
            onLinked(opened.data.player);
          }}
        >
          {busy ? "Collego…" : "Collega il mio Telegram"}
        </button>
        {note ? <p className="err">{note}</p> : null}
      </div>
    );
  }

  return <TelegramLogin />;
}

function BoardPhoto({ photo }: { photo?: string | null }) {
  const [src, setSrc] = useState("/logo.png");
  const [failed, setFailed] = useState(!photo);

  useEffect(() => {
    setFailed(!photo);
    setSrc("/logo.png");
    if (!photo) return;
    let objectUrl = "";
    let cancelled = false;
    const initData = telegramInitData();
    fetch(photo, {
      credentials: "include",
      headers: initData ? { "x-telegram-init-data": initData } : {},
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("photo");
        const blob = await response.blob();
        if (blob.type && !blob.type.startsWith("image/")) throw new Error("photo");
        objectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setSrc(objectUrl);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo]);

  const showPhoto = Boolean(photo) && !failed && src !== "/logo.png";
  return (
    <img
      className={`board-photo${showPhoto ? "" : " fallback"}`}
      src={showPhoto ? src : "/logo.png"}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

function TelegramLogin() {
  const box = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("Carico il collegamento Telegram…");

  useEffect(() => {
    let cancelled = false;
    api("/api/telegram-bot").then(({ data }) => {
      if (cancelled || !box.current) return;
      if (!data.username || typeof data.state !== "string") {
        setNote(data.error || "Il collegamento Telegram è disponibile sull'app pubblicata.");
        return;
      }
      setNote("");
      const script = document.createElement("script");
      script.src = "https://telegram.org/js/telegram-widget.js?22";
      script.async = true;
      script.setAttribute("data-telegram-login", data.username);
      script.setAttribute("data-size", "large");
      script.setAttribute("data-radius", "12");
      const authUrl = new URL("/api/telegram-callback", window.location.origin);
      authUrl.searchParams.set("state", data.state);
      script.setAttribute("data-auth-url", authUrl.toString());
      box.current.replaceChildren(script);
    }).catch(() => {
      if (!cancelled) setNote("Non riesco ad aprire il collegamento Telegram.");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="telegram-login" ref={box} />
      {note ? <p className="muted">{note}</p> : null}
      <p className="note">Se il pulsante non compare, in BotFather il dominio del login deve essere guacha-league.apps.grok.bot.</p>
    </div>
  );
}
