"use client";

import { useEffect, useMemo, useState } from "react";
import { AvocadoCoin, AvocadoLogo, Guacha } from "./Avocado";
import { BUILDS, CARDS, CHALLENGE, LINKS, QUIZ, SHOP, SNAPSHOT_DATE } from "@/lib/data";

type Player = {
  name: string;
  guac: number;
  streak: number;
  checkedInToday: boolean;
  quizDone: boolean;
  challengeDone: boolean;
  prediction: string | null;
  cards: string[];
  cosmetics: string[];
  title: string | null;
  weekEarned: number;
};

type Tab = "home" | "gioca" | "carte" | "classifica" | "guac";
type PlayMode = "menu" | "quiz" | "challenge" | "predict";

function telegramInitData() {
  return (window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ?? "";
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
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [player, setPlayer] = useState<Player | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [play, setPlay] = useState<PlayMode>("menu");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [jump, setJump] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [board, setBoard] = useState<{ name: string; title: string | null; week: number; sample?: boolean; you?: boolean }[]>([]);
  const [ledger, setLedger] = useState<{ amount: number; reason: string }[]>([]);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoverInput, setRecoverInput] = useState("");
  const [saved, setSaved] = useState(false);

  const frame = player?.cosmetics.includes("frame-ciano") ? "ciano" : "";

  function flash(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  }

  async function boot(chosen: string) {
    setError("");
    const { data } = await api("/api/session", { method: "POST", body: JSON.stringify({ name: chosen }) });
    if (data.needsName) {
      setPlayer(null);
      return;
    }
    if (!data.player) {
      setError(data.error || "Non riesco ad entrare nella League");
      return;
    }
    setPlayer(data.player);
    localStorage.setItem("guacha-league-name", data.player.name);
    if (data.recoveryCode) setRecoveryCode(data.recoveryCode);
    const state = await api("/api/state");
    if (state.data.player) setPlayer(state.data.player);
    if (state.data.ledger) setLedger(state.data.ledger);
    setSaved(Boolean(state.data.player));
  }

  async function recover() {
    setError("");
    const { data } = await api("/api/recover", { method: "POST", body: JSON.stringify({ code: recoverInput }) });
    if (!data.player) {
      setError(data.error || "Codice non valido");
      return;
    }
    setPlayer(data.player);
    localStorage.setItem("guacha-league-name", data.player.name);
    const state = await api("/api/state");
    if (state.data.player) setPlayer(state.data.player);
    if (state.data.ledger) setLedger(state.data.ledger);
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
    const start = () => {
      const tg = (window as unknown as { Telegram?: { WebApp?: { ready: () => void; expand: () => void; initData?: string } } }).Telegram?.WebApp;
      tg?.ready();
      tg?.expand();
      const saved = localStorage.getItem("guacha-league-name") || "";
      if (tg?.initData) {
        boot("").finally(() => setReady(true));
      } else if (saved) {
        setName(saved);
        boot(saved).finally(() => setReady(true));
      } else {
        setReady(true);
      }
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
    if (tab !== "classifica") return;
    api("/api/leaderboard").then(({ data }) => {
      const live = (data.live ?? []) as { name: string; title: string | null; week: number; you?: boolean }[];
      setBoard([...live].sort((a, b) => b.week - a.week));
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

  const quiz = QUIZ;
  const challenge = CHALLENGE;
  const current = play === "quiz" ? quiz[step] : challenge[step];

  const owned = useMemo(() => new Set(player?.cards ?? []), [player]);

  if (!ready) return <main className="name-gate"><div><AvocadoLogo className="logo-img gate-logo" alt="" /><p>Guacha sta scaldando i Guac…</p></div></main>;

  if (!player) {
    return (
      <main className="name-gate">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            boot(name || "Avocado");
          }}
        >
          <AvocadoLogo className="logo-img gate-logo" alt="Logo avocado di Guach a Mole" />
          <h2>Guacha League</h2>
          <p className="muted">Scegli il nome con cui comparirai tra gli Avocadi. I progressi restano salvati sul server. Da Telegram ritrovi lo stesso account ogni volta che riapri l&apos;app.</p>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Il tuo nome" />
          {error ? <p className="err">{error}</p> : null}
          <button className="btn" type="submit">Entra nella League</button>
        </form>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            recover();
          }}
        >
          <h2>Ho già un account</h2>
          <p className="muted">Inserisci il codice di recupero per ritrovare Guac e carte su questo telefono.</p>
          <input type="text" value={recoverInput} onChange={(e) => setRecoverInput(e.target.value)} maxLength={24} placeholder="Codice di recupero" autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
          <button className="btn ghost" type="submit">Recupera account</button>
        </form>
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

  return (
    <main className="app">
      {recoveryCode ? (
        <section className="panel">
          <h2>Codice di recupero</h2>
          <p className="muted">Salvalo. I Guac restano sul server, e questo codice li riporta su un altro telefono o browser.</p>
          <p className="big-code">{recoveryCode}</p>
          <button className="btn ghost" type="button" onClick={() => setRecoveryCode("")}>L&apos;ho salvato</button>
        </section>
      ) : null}

      <header className="top">
        <div className="brand"><AvocadoLogo className="logo-img coin" alt="" /> Guacha League</div>
        <button className="guac-pill" type="button" onClick={() => setTab("guac")}>
          <AvocadoCoin />
          {player.guac} Guac
        </button>
      </header>

      {tab === "home" ? (
        <>
          <section className="hero">
            <button
              className={`mascot ${jump ? "salta" : ""}`}
              type="button"
              aria-label="Tocca Guacha"
              onClick={() => {
                setJump(true);
                window.setTimeout(() => setJump(false), 700);
              }}
            >
              <Guacha jumping={jump} />
            </button>
            <p className="bubble">
              <b>Ciao {player.name}</b>
              Tocca l&apos;avocado. Poi gioca, prendi Guac e riempi la collezione.
            </p>
          </section>

          <section className={`panel ${frame}`}>
            <h2>Oggi</h2>
            <p className="muted">Serie: {player.streak} giorni · questa settimana {player.weekEarned} Guac</p>
            <p className="note">{saved ? "Progressi salvati e sincronizzati." : "Sto sincronizzando i progressi…"}</p>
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

          <div className="grid2">
            <button className="tile" type="button" onClick={() => { setTab("gioca"); setPlay("quiz"); setStep(0); setAnswers([]); }}>
              <b>Quiz</b>
              <span>{player.quizDone ? "Fatto per oggi" : "5 domande sul canale"}</span>
            </button>
            <button className="tile" type="button" onClick={() => { setTab("gioca"); setPlay("challenge"); setStep(0); setAnswers([]); }}>
              <b>PortWatch</b>
              <span>{player.challengeDone ? "Sfida chiusa" : "Chi è più forte oggi?"}</span>
            </button>
            <button className="tile" type="button" onClick={() => { setTab("gioca"); setPlay("predict"); }}>
              <b>Pronostico</b>
              <span>{player.prediction ? "Pick salvato" : "Chi sarà in testa?"}</span>
            </button>
            <button className="tile" type="button" onClick={() => setTab("carte")}>
              <b>Carte</b>
              <span>{player.cards.length}/10 documentari</span>
            </button>
          </div>
        </>
      ) : null}

      {tab === "gioca" ? (
        <section className="panel">
          {play === "menu" ? (
            <>
              <h2>Gioca</h2>
              <p className="muted">Ogni giorno un quiz, una sfida PortWatch e un pronostico a settimana.</p>
              <button className="btn" type="button" onClick={() => { setPlay("quiz"); setStep(0); setAnswers([]); }}>Quiz del giorno</button>
              <div style={{ height: 10 }} />
              <button className="btn ghost" type="button" onClick={() => { setPlay("challenge"); setStep(0); setAnswers([]); }}>Sfida PortWatch</button>
              <div style={{ height: 10 }} />
              <button className="btn ghost" type="button" onClick={() => setPlay("predict")}>Pronostico settimanale</button>
            </>
          ) : null}

          {(play === "quiz" || play === "challenge") && current ? (
            <>
              <h2>{play === "quiz" ? "Quiz" : "Sfida"} {step + 1}/{(play === "quiz" ? quiz : challenge).length}</h2>
              <p>{current.prompt}</p>
              {current.options.map((opt, i) => (
                <button
                  key={opt}
                  className={`choice ${answers[step] === i ? "on" : ""}`}
                  type="button"
                  onClick={() => {
                    const next = [...answers];
                    next[step] = i;
                    setAnswers(next);
                  }}
                >
                  {opt}
                </button>
              ))}
              <button
                className="btn"
                type="button"
                disabled={answers[step] === undefined}
                onClick={async () => {
                  const list = play === "quiz" ? quiz : challenge;
                  if (step < list.length - 1) {
                    setStep(step + 1);
                    return;
                  }
                  const data = await act(play === "quiz" ? "/api/quiz" : "/api/challenge", { answers });
                  if (!data.error) flash(`${data.correct} giuste · +${data.gained} Guac`);
                  setPlay("menu");
                }}
              >
                {step < (play === "quiz" ? quiz : challenge).length - 1 ? "Avanti" : "Consegna"}
              </button>
            </>
          ) : null}

          {play === "predict" ? (
            <>
              <h2>Pronostico</h2>
              <p className="muted">
                Snapshot PortWatch del {SNAPSHOT_DATE}. Scegli chi pensi resterà in testa. Se a fine settimana è ancora primo, prendi 20 Guac. Il link porta alla classifica pubblica, non ai download.
              </p>
              {BUILDS.map((b) => (
                <button
                  key={b.id}
                  className={`choice ${player.prediction === b.id ? "on" : ""}`}
                  type="button"
                  disabled={Boolean(player.prediction)}
                  onClick={async () => {
                    const data = await act("/api/predict", { buildId: b.id });
                    if (!data.error) flash("Pronostico salvato. I Guac arrivano a fine settimana se indovini.");
                  }}
                >
                  {b.name} · {b.score}% · {b.fps} fps
                </button>
              ))}
              <p className="note">
                Fonte: <a href={LINKS.portwatch} target="_blank" rel="noreferrer">PortWatch VI</a>
              </p>
              <button className="btn ghost" type="button" onClick={() => setPlay("menu")}>Torna ai giochi</button>
            </>
          ) : null}
          {error ? <p className="err">{error}</p> : null}
        </section>
      ) : null}

      {tab === "carte" ? (
        <section>
          <h2>Collezione</h2>
          <p className="muted">Le carte dei documentari si sbloccano con i Guac. Poi puoi riaprire il video su YouTube.</p>
          <div className="cards">
            {CARDS.map((card) => {
              const have = owned.has(card.id);
              return (
                <article key={card.id} className={`doc ${card.rarity} ${have ? "" : "locked"}`}>
                  <small>{card.rarity}</small>
                  <b>{card.title}</b>
                  <small>{card.blurb}</small>
                  {have ? (
                    <p><a href={card.youtube} target="_blank" rel="noreferrer">Guarda</a></p>
                  ) : (
                    <button
                      className="btn"
                      type="button"
                      onClick={async () => {
                        const data = await act("/api/unlock", { cardId: card.id });
                        if (!data.error) flash(`Sbloccata: ${card.title}`);
                      }}
                    >
                      {card.cost} Guac
                    </button>
                  )}
                </article>
              );
            })}
          </div>
          {error ? <p className="err">{error}</p> : null}
        </section>
      ) : null}

      {tab === "classifica" ? (
        <section className="panel ciano">
          <h2>Avocadi</h2>
          <p className="muted">Guac guadagnati questa settimana.</p>
          {board.length === 0 ? <p className="muted">Ancora nessuno in classifica questa settimana.</p> : null}
          {board.map((row, i) => (
            <div className="row" key={`${row.name}-${i}`}>
              <span>
                {i + 1}. {row.name}{row.title ? ` · ${row.title}` : ""}
                {row.you ? " · tu" : ""}
              </span>
              <b>{row.week}</b>
            </div>
          ))}
        </section>
      ) : null}

      {tab === "guac" ? (
        <>
          <section className="panel">
            <div className="wallet-hero">
              <AvocadoCoin className="coin" />
              <div className="big">{player.guac}</div>
              <p className="muted">Guac, la valuta avocado della League</p>
            </div>
            <p className="note">
              I Guac si guadagnano giocando e si spendono in carte e titoli. Sono punti di gioco: non sono un token, non si comprano e non si convertono in denaro.
            </p>
          </section>
          <section className="panel ciano">
            <h2>Bottega</h2>
            {SHOP.map((item) => (
              <div className="row" key={item.id}>
                <span>
                  <b>{item.name}</b>
                  <br />
                  <small className="muted">{item.blurb}</small>
                </span>
                <button
                  className="btn"
                  style={{ width: 110 }}
                  type="button"
                  disabled={item.kind !== "pack" && player.cosmetics.includes(item.id)}
                  onClick={async () => {
                    const data = await act("/api/shop", { itemId: item.id });
                    if (data.unlocked) flash(`Trovata: ${data.unlocked}`);
                    else if (!data.error) flash(`Preso: ${item.name}`);
                  }}
                >
                  {item.kind !== "pack" && player.cosmetics.includes(item.id) ? "Tuo" : `${item.cost}`}
                </button>
              </div>
            ))}
          </section>
          <section className="panel">
            <h2>Codice di recupero</h2>
            <p className="muted">L&apos;account resta salvato. Da Telegram lo ritrovi riaprendo l&apos;app. Su un altro telefono o browser usa questo codice. Crearne uno nuovo annulla il precedente.</p>
            {recoveryCode ? <p className="big-code">{recoveryCode}</p> : null}
            <button
              className="btn ghost"
              type="button"
              onClick={async () => {
                const { data } = await api("/api/recovery", { method: "POST", body: "{}" });
                if (data.recoveryCode) setRecoveryCode(data.recoveryCode);
                else setError(data.error || "Non riesco a creare il codice");
              }}
            >
              Crea un nuovo codice
            </button>
          </section>
          <section className="panel">
            <h2>Movimenti</h2>
            {ledger.map((row, i) => (
              <div className="row" key={`${row.reason}-${i}`}>
                <span>{row.reason}</span>
                <b>{row.amount > 0 ? `+${row.amount}` : row.amount}</b>
              </div>
            ))}
          </section>
        </>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}

      <nav className="nav">
        {([
          ["home", "Home"],
          ["gioca", "Gioca"],
          ["carte", "Carte"],
          ["classifica", "Classifica"],
          ["guac", "Guac"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} type="button" onClick={() => { setTab(id); if (id === "gioca") setPlay("menu"); }}>
            {label}
          </button>
        ))}
      </nav>
    </main>
  );
}
