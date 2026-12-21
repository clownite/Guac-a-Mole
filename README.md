# Guacha League

Mini App / web app per la community di Guach a Mole.

Si gioca, si guadagnano **Guac** (la valuta avocado) e si sbloccano le carte dei documentari.

## Cosa c'è

- Check-in giornaliero e serie
- Quiz sul canale
- Sfida sulla classifica pubblica di PortWatch VI
- Pronostico settimanale
- Collezione documentari
- Bottega di titoli e bordi
- Classifica settimanale

I Guac sono punti di gioco. Non sono un token e non si convertono in denaro.

I progressi restano nel database dell'app. Da Telegram l'account torna all'apertura. Fuori da Telegram si rientra con il codice di recupero, e la sessione del browser si rinnova a ogni visita.

I dati PortWatch sono uno snapshot del 21 dicembre 2026, con link alla classifica pubblica e senza link di download.

## Avvio

```bash
npm install
npm run dev
```

Senza `DATABASE_URL` l'app usa un database locale PGlite in `.pglite/`.
