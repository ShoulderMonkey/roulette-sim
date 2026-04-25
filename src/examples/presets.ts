// src/examples/presets.ts
// DECISION: i preset sono costanti statiche, non salvate in localStorage.
// Vengono mostrati come sezione "sola lettura" nella StrategyLibrary.
// Il codice è scritto per sopravvivere al transpiler regex-based di strategyRunner:
// - nessuna annotazione su variabili locali con tipi primitivi (number, string, boolean)
// - type annotations solo su parametri e return type (gestiti dai pattern regex)

export interface PresetStrategy {
  id: string;
  name: string;
  description: string;
  code: string;
}

export const PRESETS: PresetStrategy[] = [
  {
    id: 'preset-flatbet',
    name: 'Flat Betting',
    description: 'Punta sempre la stessa cifra fissa. Rischio minimo.',
    code: `// Flat Betting
// Strategia base: punta sempre lo stesso importo fisso.
// Nessuna progressione — ideale per studiare la house edge pura.

const strategy: Strategy = {
  name: 'Flat Betting',
  description: 'Punta sempre la stessa cifra fissa (2% del bankroll iniziale) sul rosso.',

  getBets(context: StrategyContext): Bet[] {
    const bet = Math.max(1, Math.floor(context.initialBankroll * 0.02));
    if (context.bankroll < bet) return [];
    return [{ type: { kind: 'red' }, amount: bet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-martingale',
    name: 'Martingala',
    description: 'Raddoppia dopo ogni perdita. Reset dopo ogni vincita.',
    code: `// Martingala
// La strategia più famosa: raddoppia la puntata dopo ogni perdita.
// Torna alla puntata base dopo ogni vincita.
// Attenzione: le perdite consecutive esauriscono rapidamente il bankroll.

const strategy: Strategy = {
  name: 'Martingala',
  description: 'Raddoppia la puntata dopo ogni perdita sul rosso.',

  getBets(context: StrategyContext): Bet[] {
    const baseBet = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    let currentBet = baseBet;

    if (context.sessionBets.length > 0) {
      const last = context.sessionBets[0];
      if (last.bets.length > 0) {
        const lastAmount = last.bets[0].amount;
        if (last.won) {
          currentBet = baseBet;
        } else {
          currentBet = lastAmount * 2;
        }
      }
    }

    if (currentBet > context.bankroll) {
      currentBet = context.bankroll >= baseBet ? context.bankroll : 0;
    }
    if (currentBet <= 0) return [];

    return [{ type: { kind: 'red' }, amount: currentBet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-dalembert',
    name: "D'Alembert",
    description: '+1 unità dopo ogni perdita, -1 dopo ogni vincita. Progressione lineare.',
    code: `// D'Alembert
// Progressione lineare: aumenta di 1 unità dopo ogni perdita,
// diminuisce di 1 dopo ogni vincita. Meno aggressiva della Martingala.

const strategy: Strategy = {
  name: "D'Alembert",
  description: "Aumenta di 1 unità dopo ogni perdita, diminuisce di 1 dopo ogni vincita.",

  getBets(context: StrategyContext): Bet[] {
    const unit = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    // Ricostruisce il livello corrente dalla storia (ordine cronologico)
    let step = 0;
    for (let i = context.sessionBets.length - 1; i >= 0; i--) {
      if (!context.sessionBets[i].won) {
        step++;
      } else {
        step = Math.max(0, step - 1);
      }
    }

    const bet = unit * (step + 1);
    if (context.bankroll < bet) return [];
    return [{ type: { kind: 'red' }, amount: bet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-fibonacci',
    name: 'Fibonacci',
    description: 'Avanza nella sequenza di Fibonacci dopo perdita, torna indietro di 2 dopo vincita.',
    code: `// Fibonacci
// Usa la sequenza di Fibonacci come progressione delle puntate.
// Dopo una perdita: avanza di 1 posizione.
// Dopo una vincita: torna indietro di 2 posizioni.

const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610];

const strategy: Strategy = {
  name: 'Fibonacci',
  description: 'Progressione basata sulla sequenza di Fibonacci. Avanza dopo perdita, torna indietro di 2 dopo vincita.',

  getBets(context: StrategyContext): Bet[] {
    const unit = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    // Ricostruisce la posizione nella sequenza dalla storia
    let idx = 0;
    for (let i = context.sessionBets.length - 1; i >= 0; i--) {
      if (!context.sessionBets[i].won) {
        idx = Math.min(idx + 1, FIB.length - 1);
      } else {
        idx = Math.max(0, idx - 2);
      }
    }

    const bet = unit * FIB[idx];
    if (context.bankroll < bet) return [];
    return [{ type: { kind: 'red' }, amount: bet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-paroli',
    name: 'Paroli',
    description: 'Raddoppia dopo ogni vincita. Reset dopo 3 vincite consecutive o dopo una perdita.',
    code: `// Paroli (Reverse Martingala)
// Sfrutta le vincite consecutive: raddoppia dopo ogni win.
// Reset automatico dopo 3 vincite di fila o dopo qualsiasi perdita.
// Rischio controllato: si perde solo la puntata base.

const strategy: Strategy = {
  name: 'Paroli',
  description: 'Raddoppia dopo ogni vincita. Reset dopo 3 vincite consecutive o dopo una perdita.',

  getBets(context: StrategyContext): Bet[] {
    const unit = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    // Conta le vincite consecutive più recenti (i=0 è il giro più recente)
    let wins = 0;
    for (let i = 0; i < context.sessionBets.length; i++) {
      if (context.sessionBets[i].won && wins < 3) {
        wins++;
      } else {
        break;
      }
    }
    // Dopo 3 vincite consecutive si resetta
    if (wins >= 3) wins = 0;

    const bet = unit * Math.pow(2, wins);
    if (context.bankroll < bet) return [];
    return [{ type: { kind: 'red' }, amount: bet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-labouchere',
    name: 'Labouchère',
    description: 'Sistema a cancellazione. Punta la somma del primo e dell\'ultimo numero della sequenza.',
    code: `// Labouchère (Cancellation System)
// Sequenza iniziale: [1, 2, 3, 4] → target profit = 10 unità.
// Puntata = primo + ultimo elemento della sequenza.
// Vincita: cancella primo e ultimo. Perdita: aggiunge la puntata in fondo.
// Il ciclo termina quando la sequenza è vuota.

const INITIAL_SEQ = [1, 2, 3, 4];

const strategy: Strategy = {
  name: 'Labouchère',
  description: 'Sistema a cancellazione: somma primo + ultimo elemento. Cancella se vinci, aggiungi se perdi.',

  getBets(context: StrategyContext): Bet[] {
    const unit = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    // Ricostruisce la sequenza attuale dalla storia (ordine cronologico)
    let seq = [...INITIAL_SEQ];
    for (let i = context.sessionBets.length - 1; i >= 0; i--) {
      if (seq.length === 0) seq = [...INITIAL_SEQ];
      const betSize = seq.length === 1 ? seq[0] : seq[0] + seq[seq.length - 1];
      if (context.sessionBets[i].won) {
        seq = seq.length <= 2 ? [] : seq.slice(1, -1);
      } else {
        seq = [...seq, betSize];
      }
    }
    if (seq.length === 0) seq = [...INITIAL_SEQ];

    const betSize = seq.length === 1 ? seq[0] : seq[0] + seq[seq.length - 1];
    const amount = betSize * unit;
    if (context.bankroll < amount) return [];
    return [{ type: { kind: 'red' }, amount }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-oscarsgrind',
    name: "Oscar's Grind",
    description: 'Aumenta la puntata di 1 unità solo dopo una vincita. Obiettivo: 1 unità di profitto per ciclo.',
    code: `// Oscar's Grind
// Strategia conservativa: aumenta la puntata di 1 unità solo dopo una vincita.
// Obiettivo per ciclo: guadagnare 1 unità base, poi ricominciare.
// Non aumenta mai dopo una perdita — protegge il bankroll.

const strategy: Strategy = {
  name: "Oscar's Grind",
  description: "Incrementa la puntata di 1 unità dopo ogni vincita. Reset quando raggiungi 1 unità di profitto nel ciclo.",

  getBets(context: StrategyContext): Bet[] {
    const unit = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    let cycleBet = unit;
    let cycleProfit = 0;

    // Ricostruisce lo stato del ciclo dalla storia (ordine cronologico)
    for (let i = context.sessionBets.length - 1; i >= 0; i--) {
      const sb = context.sessionBets[i];
      const betAmount = sb.bets.length > 0 ? sb.bets[0].amount : unit;
      const spinProfit = sb.won ? betAmount : -betAmount;
      cycleProfit += spinProfit;

      if (cycleProfit >= unit) {
        // Ciclo completato: reset
        cycleProfit = 0;
        cycleBet = unit;
      } else if (sb.won) {
        // Vincita in ciclo in perdita: aumenta la puntata
        // ma non più di quanto serve per chiudere il ciclo
        const needed = unit - cycleProfit;
        cycleBet = Math.min(cycleBet + unit, Math.max(unit, needed));
      }
      // Perdita: cycleBet rimane invariato
    }

    if (context.bankroll < cycleBet) return [];
    return [{ type: { kind: 'red' }, amount: cycleBet }];
  },
};

export default strategy;
`,
  },
  {
    id: 'preset-jamesbond',
    name: 'James Bond',
    description: 'Distribuzione fissa su tre zone: numeri alti, dozzina centrale, zero.',
    code: `// James Bond
// Strategia con copertura multipla: distribuisce il budget su tre zone.
// Distribuzione classica (scalata al bankroll):
//   70% → numeri alti 19-36 (payout 1:1)
//   25% → dozzina 2, 13-24 (payout 2:1, approssima 13-18 del sistema originale)
//    5% → zero (payout 35:1)
// Copre 26/37 numeri. Perde solo su 1-12 (escl. 13).

const strategy: Strategy = {
  name: 'James Bond',
  description: 'Copertura su tre zone: 70% high, 25% dozzina 2, 5% zero. Budget = 2% del bankroll iniziale.',

  getBets(context: StrategyContext): Bet[] {
    // Budget per giro = 2% del bankroll iniziale, suddiviso in 20 parti
    const base = Math.max(1, Math.floor(context.initialBankroll * 0.001));
    const highBet = base * 14;   // 70% del budget
    const dozenBet = base * 5;   // 25% del budget
    const zeroBet = base * 1;    // 5% del budget
    const total = highBet + dozenBet + zeroBet;

    if (context.bankroll < total) return [];
    return [
      { type: { kind: 'high' }, amount: highBet },
      { type: { kind: 'dozen', group: 2 }, amount: dozenBet },
      { type: { kind: 'straight', number: 0 }, amount: zeroBet },
    ];
  },
};

export default strategy;
`,
  },
];
