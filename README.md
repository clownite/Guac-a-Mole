# Guacha League

Mini App / web app per la community di Guach a Mole.

Si gioca, si guadagnano **Guac** (la valuta avocado) e si sbloccano le carte dei documentari.

## Cosa c'è

- Check-in giornaliero e serie
- In Home un messaggio diverso a ogni apertura, con consigli e cose del mondo. Al tap si chiude come una cartolina e dopo 70 secondi ne compare un altro
- Lo sfondo è una notte viola con luci lente da avocado, e qualche avocado del logo che scivola piano ai bordi
- In Home il sorriso del logo centrale si chiude e poi si riapre con il sorriso del logo
- Salto di Guacha: un gioco breve con il logo avocado. Il server rifà la partita dai salti e salva il record del giorno
- Pronostico settimanale
- Collezione documentari: ogni carta lucida si ottiene solo dopo aver visto il video, e si gira con un tocco. Il tempo conta solo mentre la posizione del video avanza. Dietro ci sono descrizione, Attacco e Difesa, e l'avocado prende il colore della carta
- Bottega di bordi, con un glow lento in classifica
- Classifica settimanale dei Guac e classifica di chi ha più carte

I Guac sono punti di gioco. Non sono un token e non si convertono in denaro.

I progressi restano nel database dell'app. All'avvio Telegram carica il profilo collegato. Dal PC si accede con lo stesso Telegram e si ritrova lo stesso profilo. Il nome pubblico di gioco non usa il nome Telegram. Perché l'accesso dal PC funzioni, in BotFather va impostato il dominio `guacha-league.apps.grok.bot` con `/setdomain`.

I dati PortWatch sono uno snapshot del 21 dicembre 2026, con link alla classifica pubblica e senza link di download.

## Avvio

```bash
npm install
npm run dev
```

Senza `DATABASE_URL` l'app usa un database locale PGlite in `.pglite/`.
