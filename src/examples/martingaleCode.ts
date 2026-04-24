// Codice di esempio Martingala da mostrare nell'editor al primo avvio
export const MARTINGALE_CODE = `// Strategia Martingala
// Raddoppia la puntata base dopo ogni perdita.
// Torna alla puntata base dopo ogni vincita.

const strategy: Strategy = {
  name: 'Martingala',
  description: 'Raddoppia la puntata dopo ogni perdita sul rosso.',

  getBets(context: StrategyContext): Bet[] {
    // Puntata base: 1% del bankroll iniziale (minimo 1)
    const baseBet = Math.max(1, Math.floor(context.initialBankroll * 0.01));

    let currentBet = baseBet;

    if (context.sessionBets.length > 0) {
      // sessionBets[0].won = true se l'ultimo giro è stato vincente
      // sessionBets[0].bets = puntate piazzate all'ultimo giro
      const last = context.sessionBets[0];

      if (last.bets.length > 0) {
        const lastAmount = last.bets[0].amount;

        if (last.won) {
          // Vincita: torna alla puntata base
          currentBet = baseBet;
        } else {
          // Perdita: raddoppia
          currentBet = lastAmount * 2;
        }
      }
    }

    // Se non possiamo permetterci la puntata, punta il bankroll rimanente
    if (currentBet > context.bankroll) {
      if (context.bankroll >= baseBet) {
        currentBet = context.bankroll;
      } else {
        return []; // Bankroll esaurito
      }
    }

    return [{ type: { kind: 'red' }, amount: currentBet }];
  },
};

export default strategy;
`;
