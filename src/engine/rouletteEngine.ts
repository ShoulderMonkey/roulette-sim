// src/engine/rouletteEngine.ts

import type { Bet, SpinBets, SpinResult, Strategy, StrategyContext } from '../types/strategy';

// Numeri rossi nella roulette europea
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export class InvalidBetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidBetError';
  }
}

export function spinWheel(): SpinResult {
  const number = Math.floor(Math.random() * 37); // 0-36

  let color: SpinResult['color'];
  if (number === 0) {
    color = 'green';
  } else if (RED_NUMBERS.has(number)) {
    color = 'red';
  } else {
    color = 'black';
  }

  const isOdd = number !== 0 && number % 2 !== 0;

  let dozen: 1 | 2 | 3 | null = null;
  if (number >= 1 && number <= 12) dozen = 1;
  else if (number >= 13 && number <= 24) dozen = 2;
  else if (number >= 25 && number <= 36) dozen = 3;

  let column: 1 | 2 | 3 | null = null;
  if (number !== 0) {
    const col = number % 3;
    if (col === 1) column = 1;
    else if (col === 2) column = 2;
    else column = 3; // col === 0 → 3a colonna
  }

  return { number, color, isOdd, dozen, column };
}

export function resolveBets(bets: Bet[], result: SpinResult): number {
  let netProfit = 0;

  for (const bet of bets) {
    if (bet.amount <= 0) {
      throw new InvalidBetError(`Bet amount must be > 0, got ${bet.amount}`);
    }

    const { type, amount } = bet;
    let won = false;
    let payout = 0;

    switch (type.kind) {
      case 'straight':
        won = result.number === type.number;
        payout = 35;
        break;
      case 'red':
        won = result.color === 'red';
        payout = 1;
        break;
      case 'black':
        won = result.color === 'black';
        payout = 1;
        break;
      case 'odd':
        won = result.isOdd;
        payout = 1;
        break;
      case 'even':
        won = !result.isOdd && result.number !== 0;
        payout = 1;
        break;
      case 'low':
        won = result.number >= 1 && result.number <= 18;
        payout = 1;
        break;
      case 'high':
        won = result.number >= 19 && result.number <= 36;
        payout = 1;
        break;
      case 'dozen':
        won = result.dozen === type.group;
        payout = 2;
        break;
      case 'column':
        won = result.column === type.group;
        payout = 2;
        break;
    }

    if (won) {
      netProfit += amount * payout; // vincita netta (non include la puntata restituita)
    } else {
      netProfit -= amount;
    }
  }

  return netProfit;
}

export interface SimulationConfig {
  initialBankroll: number;
  maxSpins: number;
  targetBankroll: number; // 0 = nessun target
}

export interface SpinRecord {
  spinIndex: number;
  result: SpinResult;
  bets: Bet[];
  profit: number;
  bankrollAfter: number;
}

export interface SimulationResult {
  records: SpinRecord[];
  finalBankroll: number;
  totalSpins: number;
  netProfit: number;
  maxDrawdown: number;     // massima perdita consecutiva dal picco
  winRate: number;         // % spin con profitto netto > 0
  stopReason: 'max_spins' | 'ruin' | 'target_reached';
}

// --- Multi-run (Monte Carlo) types and helpers ---

export interface MultiRunResult {
  runs: SimulationResult[];
  ruinRate: number;              // fraction 0..1 of runs that ended in ruin
  targetRate: number;            // fraction 0..1 of runs that reached target
  medianFinalBankroll: number;
  meanFinalBankroll: number;
  p10FinalBankroll: number;      // 10th percentile of final bankrolls
  p90FinalBankroll: number;      // 90th percentile of final bankrolls
  medianNetProfit: number;
  medianMaxDrawdown: number;
  medianWinRate: number;
}

function _median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function _percentile(sorted: number[], p: number): number {
  const idx = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (idx - lower);
}

export function computeMultiRunResult(runs: SimulationResult[]): MultiRunResult {
  if (runs.length === 0) throw new Error('computeMultiRunResult requires at least one run');

  const n = runs.length;
  const ruinCount = runs.filter((r) => r.stopReason === 'ruin').length;
  const targetCount = runs.filter((r) => r.stopReason === 'target_reached').length;

  const finalBankrolls = runs.map((r) => r.finalBankroll).sort((a, b) => a - b);
  const netProfits = runs.map((r) => r.netProfit).sort((a, b) => a - b);
  const maxDrawdowns = runs.map((r) => r.maxDrawdown).sort((a, b) => a - b);
  const winRates = runs.map((r) => r.winRate).sort((a, b) => a - b);

  return {
    runs,
    ruinRate: ruinCount / n,
    targetRate: targetCount / n,
    medianFinalBankroll: _median(finalBankrolls),
    meanFinalBankroll: finalBankrolls.reduce((s, v) => s + v, 0) / n,
    p10FinalBankroll: _percentile(finalBankrolls, 10),
    p90FinalBankroll: _percentile(finalBankrolls, 90),
    medianNetProfit: _median(netProfits),
    medianMaxDrawdown: _median(maxDrawdowns),
    medianWinRate: _median(winRates),
  };
}

// -------------------------------------------------

export function runSimulation(strategy: Strategy, config: SimulationConfig): SimulationResult {
  const { initialBankroll, maxSpins, targetBankroll } = config;
  let bankroll = initialBankroll;
  const records: SpinRecord[] = [];
  const history: SpinResult[] = [];
  const sessionBets: SpinBets[] = [];

  let peakBankroll = initialBankroll;
  let maxDrawdown = 0;
  let winsCount = 0;

  let stopReason: SimulationResult['stopReason'] = 'max_spins';
  let previousBankroll: number | null = null;

  for (let i = 0; i < maxSpins; i++) {
    // Controlla condizioni di stop anticipato
    if (bankroll <= 0) {
      stopReason = 'ruin';
      break;
    }
    if (targetBankroll > 0 && bankroll >= targetBankroll) {
      stopReason = 'target_reached';
      break;
    }

    const context: StrategyContext = {
      bankroll,
      initialBankroll,
      previousBankroll,
      history: [...history],
      sessionBets: [...sessionBets],
    };

    const bets = strategy.getBets(context);

    // Salta il giro se nessuna puntata
    if (bets.length === 0) {
      continue;
    }

    // Valida che la somma delle puntate non superi il bankroll
    const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);
    if (totalBet > bankroll) {
      // Rifiuta le puntate e salta il giro
      continue;
    }

    const result = spinWheel();
    const profit = resolveBets(bets, result);
    previousBankroll = bankroll;
    bankroll += profit;

    // Aggiorna maxDrawdown
    if (bankroll > peakBankroll) peakBankroll = bankroll;
    const drawdown = peakBankroll - bankroll;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;

    if (profit > 0) winsCount++;

    history.unshift(result);
    sessionBets.unshift({ bets, won: profit > 0 });

    records.push({
      spinIndex: i,
      result,
      bets,
      profit,
      bankrollAfter: bankroll,
    });
  }

  const totalSpins = records.length;
  const winRate = totalSpins > 0 ? winsCount / totalSpins : 0;

  // Controlla di nuovo dopo il loop per il caso "bankroll <= 0 al termine"
  if (stopReason === 'max_spins' && bankroll <= 0) {
    stopReason = 'ruin';
  }

  return {
    records,
    finalBankroll: bankroll,
    totalSpins,
    netProfit: bankroll - initialBankroll,
    maxDrawdown,
    winRate,
    stopReason,
  };
}
