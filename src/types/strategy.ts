// src/types/strategy.ts

export type BetType =
  | { kind: 'straight'; number: number }           // singolo numero (payout 35:1)
  | { kind: 'red' }                                // rosso (payout 1:1)
  | { kind: 'black' }                              // nero (payout 1:1)
  | { kind: 'odd' }                                // dispari (payout 1:1)
  | { kind: 'even' }                               // pari (payout 1:1)
  | { kind: 'low' }                                // 1-18 (payout 1:1)
  | { kind: 'high' }                               // 19-36 (payout 1:1)
  | { kind: 'dozen'; group: 1 | 2 | 3 }           // dozzina (payout 2:1)
  | { kind: 'column'; group: 1 | 2 | 3 };         // colonna (payout 2:1)

export interface Bet {
  type: BetType;
  amount: number; // in unità di bankroll, deve essere > 0
}

export interface SpinResult {
  number: number;       // 0-36
  color: 'red' | 'black' | 'green';
  isOdd: boolean;
  dozen: 1 | 2 | 3 | null;  // null se 0
  column: 1 | 2 | 3 | null; // null se 0
}

export interface SpinBets {
  bets: Bet[];     // puntate piazzate in quel giro
  won: boolean;    // true se il profitto netto totale del giro è > 0
}

export interface StrategyContext {
  bankroll: number;                  // bankroll attuale (prima delle puntate di questo giro)
  initialBankroll: number;           // bankroll di partenza (costante per tutta la sessione)
  previousBankroll: number | null;   // bankroll dopo il giro precedente; null al primo giro
  history: SpinResult[];             // tutti i giri precedenti (indice 0 = più recente)
  sessionBets: SpinBets[];           // puntate + esito per ogni giro precedente (indice 0 = più recente)
}

export interface Strategy {
  name: string;
  description: string;
  /**
   * Chiamata prima di ogni spin. Restituisce la lista di puntate da piazzare.
   * Restituire [] significa "salta questo giro".
   * La somma degli amount non può superare il bankroll corrente:
   * se lo supera, le puntate vengono rifiutate e il giro viene saltato.
   */
  getBets(context: StrategyContext): Bet[];
}
