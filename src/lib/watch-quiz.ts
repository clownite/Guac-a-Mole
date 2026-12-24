export type WatchQuestion = {
  prompt: string;
  options: string[];
};

type WatchQuiz = {
  questions: WatchQuestion[];
  answers: number[];
};

const WATCH_QUIZ: Record<string, WatchQuiz> = {
  ps3: {
    questions: [
      {
        prompt: "Con cosa venne aperta la PS3, secondo il video?",
        options: [
          "Un pulsante, una calcolatrice e un numero che doveva essere casuale",
          "Un aggiornamento ufficiale di Sony",
          "Un disco di Linux comprato in negozio",
          "Un cavo HDMI modificato",
        ],
      },
      {
        prompt: "Per quanto tempo restò spento il PlayStation Network?",
        options: ["Un giorno", "Più di tre settimane", "Un'ora", "Un anno"],
      },
    ],
    answers: [0, 1],
  },
  gta: {
    questions: [
      {
        prompt: "Come si chiamava il prototipo da cui nacque Grand Theft Auto?",
        options: ["Lemmings City", "Vice Patrol", "Race 'n' Chase", "Liberty Chase"],
      },
      {
        prompt: "Nel primo Grand Theft Auto, dove si prendono le missioni?",
        options: ["In un menu elegante", "Dal sindaco", "In caserma", "Alle cabine telefoniche"],
      },
    ],
    answers: [2, 3],
  },
  nintendo: {
    questions: [
      {
        prompt: "All'E3 1995, cosa disse il collega chiamato sul palco da Sony?",
        options: ["Il nome della console", "Solo il prezzo, 299 dollari", "La data di uscita in Europa", "Il numero di giochi al lancio"],
      },
      {
        prompt: "Quanto pagò Terry Diebold per le scatole in cui c'era il prototipo?",
        options: ["75 dollari", "299 dollari", "360.000 dollari", "1.200.000 dollari"],
      },
    ],
    answers: [1, 0],
  },
  ac: {
    questions: [
      {
        prompt: "Da quale progetto nacque Assassin's Creed?",
        options: ["Un seguito di Far Cry", "Un gioco di corse Ubisoft", "Un remake di Splinter Cell", "Uno spin-off di Prince of Persia"],
      },
      {
        prompt: "Come si chiama la macchina che fa rivivere le memorie degli antenati?",
        options: ["Animus", "Pip-Boy", "Triforza", "Pokédex"],
      },
    ],
    answers: [3, 0],
  },
  rdr: {
    questions: [
      {
        prompt: "Chi è il protagonista di Red Dead Revolver?",
        options: ["John Marston", "Red Harlow", "Arthur Morgan", "Jack Marston"],
      },
      {
        prompt: "Cosa aggiunge Undead Nightmare al mondo di Red Dead Redemption?",
        options: ["Una gara di cavalli", "Un torneo di poker", "Una pestilenza di morti viventi", "Una città moderna"],
      },
    ],
    answers: [1, 2],
  },
  rockstar: {
    questions: [
      {
        prompt: "Per quanto Take-Two comprò DMA Design, lo studio che aveva inventato GTA?",
        options: ["Un milione di dollari", "Dieci sterline", "Il prezzo non fu mai scritto", "Una sterlina"],
      },
      {
        prompt: "Quale gioco usò Rockstar per mostrare il motore RAGE?",
        options: ["Table Tennis", "GTA IV", "Manhunt", "Bully"],
      },
    ],
    answers: [3, 0],
  },
  zelda: {
    questions: [
      {
        prompt: "Quale finale, mai visto in Ocarina of Time, apre una delle tre linee temporali?",
        options: ["Zelda distrugge la Triforza", "Link perde e Ganondorf trionfa", "Link resta nel Regno Sacro", "Ganon diventa re di Termina"],
      },
      {
        prompt: "In Tears of the Kingdom, in cosa si trasforma Zelda per riparare la Master Sword?",
        options: ["In una fata", "In una statua", "In un drago immortale", "In un Korogu"],
      },
    ],
    answers: [1, 2],
  },
  tes: {
    questions: [
      {
        prompt: "Cosa doveva essere Arena all'inizio?",
        options: ["Un gioco di gladiatori", "Un simulatore di navi", "Un gioco di corse", "Un picchiaduro a turni"],
      },
      {
        prompt: "Cosa facevano i programmatori nel retrobottega quando Bethesda rischiava di fallire?",
        options: ["Scrivevano la musica di Skyrim", "Imballavano a mano le scatole dei giochi", "Disegnavano le mappe", "Vendevano console"],
      },
    ],
    answers: [0, 1],
  },
  fallout: {
    questions: [
      {
        prompt: "Cosa si era rotto nel Vault 13, costringendo il protagonista a uscire?",
        options: ["Il reattore", "La porta principale", "Il sistema di aerazione", "Il Water Chip"],
      },
      {
        prompt: "In che anno esce il primo Fallout?",
        options: ["1983", "1997", "2008", "2015"],
      },
    ],
    answers: [3, 1],
  },
  online: {
    questions: [
      {
        prompt: "Dopo la chiusura, quanti giorni restò acceso l'ultimo giocatore di Halo 2?",
        options: ["25 giorni", "7 giorni", "68 giorni", "210 giorni"],
      },
      {
        prompt: "Per quanti giorni FishGuy restò connesso a Mario Kart 7?",
        options: ["25 giorni", "68 giorni", "210 giorni", "14 giorni"],
      },
    ],
    answers: [0, 2],
  },
};

export function watchQuestions(cardId: string): WatchQuestion[] | null {
  const quiz = WATCH_QUIZ[cardId];
  return quiz ? quiz.questions : null;
}

export function watchCheckpoint(cardId: string): WatchQuestion | null {
  return WATCH_QUIZ[cardId]?.questions[0] ?? null;
}

export function watchCheckpointMatch(cardId: string, answer: number): boolean {
  return WATCH_QUIZ[cardId]?.answers[0] === answer;
}

export function watchAnswersMatch(cardId: string, answers: number[]): boolean {
  const quiz = WATCH_QUIZ[cardId];
  if (!quiz || answers.length !== quiz.answers.length) return false;
  return quiz.answers.every((answer, index) => answers[index] === answer);
}
