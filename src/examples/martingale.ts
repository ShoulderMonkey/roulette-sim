// src/examples/martingale.ts
//
// Strategia Martingala: raddoppia la puntata dopo ogni perdita,
// torna alla puntata base dopo ogni vincita.
//
// Questa è una strategia di esempio che mostra come implementare Strategy.
// Puoi usarla come punto di partenza per le tue strategie personalizzate.

import type { Strategy, StrategyContext, Bet, SpinBets } from '../types/strategy';

const martingaleStrategy: Strategy = {
  name: 'Martingala',
  description: 'Raddoppia la puntata base dopo ogni perdita. Torna alla puntata base dopo ogni vincita.',

  getBets(context: StrategyContext): Bet[] {
    const baseBet = Math.floor(context.initialBankroll * 0.01); // 1% del bankroll iniziale
    const minBet = Math.max(1, baseBet);

    // Determina la puntata attuale basandosi sullo storico
    let currentBet = minBet;

    if (context.sessionBets.length > 0) {
      // Guarda l'ultimo giro: sessionBets[0].won = esito, sessionBets[0].bets = puntate
      const last: SpinBets = context.sessionBets[0];

      if (last.bets.length > 0) {
        const lastAmount = last.bets[0].amount;

        if (last.won) {
          // Vincita: torna alla puntata base
          currentBet = minBet;
        } else {
          // Perdita: raddoppia
          currentBet = lastAmount * 2;
        }
      }
    }

    // Controlla che la puntata non superi il bankroll disponibile
    if (currentBet > context.bankroll) {
      // Non possiamo permetterci la puntata calcolata
      // Punta tutto il bankroll rimanente se possibile
      if (context.bankroll >= minBet) {
        currentBet = context.bankroll;
      } else {
        return []; // Non abbiamo abbastanza per neanche la puntata minima
      }
    }

    // Piazza la puntata sul rosso
    return [
      {
        type: { kind: 'red' },
        amount: currentBet,
      },
    ];
  },
};

export default martingaleStrategy;

// ============================================================
// COME SCRIVERE LA TUA STRATEGIA:
// ============================================================
//
// 1. Crea un oggetto che implementa l'interfaccia Strategy:
//    - name: string (nome della strategia)
//    - description: string (descrizione)
//    - getBets(context): Bet[] (funzione che restituisce le puntate)
//
// 2. Il parametro 'context' ti dà accesso a:
//    - context.bankroll: bankroll attuale
//    - context.initialBankroll: bankroll di partenza
//    - context.history: array dei risultati precedenti (indice 0 = più recente)
//    - context.sessionBets: array di { bets: Bet[], won: boolean } per ogni giro precedente
//
// 3. Ogni Bet ha:
//    - type: il tipo di puntata (vedi BetType)
//    - amount: la quantità da puntare (deve essere > 0)
//
// 4. Tipi di puntata disponibili:
//    { kind: 'red' }           → rosso (payout 1:1)
//    { kind: 'black' }         → nero (payout 1:1)
//    { kind: 'odd' }           → dispari (payout 1:1)
//    { kind: 'even' }          → pari (payout 1:1)
//    { kind: 'low' }           → 1-18 (payout 1:1)
//    { kind: 'high' }          → 19-36 (payout 1:1)
//    { kind: 'dozen', group: 1|2|3 }   → dozzina (payout 2:1)
//    { kind: 'column', group: 1|2|3 }  → colonna (payout 2:1)
//    { kind: 'straight', number: 0-36 } → numero singolo (payout 35:1)
//
// 5. Esporta la strategia con: export default strategy;
// ============================================================
