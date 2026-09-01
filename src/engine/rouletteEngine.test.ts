// src/engine/rouletteEngine.test.ts
// ADDED 2026-09-01: suite di test del motore di simulazione — richiesta: "Suite di test sul motore"

import { describe, it, expect, afterEach, vi } from 'vitest';
import type { Bet, SpinResult, Strategy, StrategyContext } from '../types/strategy';
import {
  InvalidBetError,
  spinWheel,
  resolveBets,
  runSimulation,
  computeMultiRunResult,
  type SimulationResult,
} from './rouletteEngine';

// --- Helper -------------------------------------------------------------

// DECISION: i SpinResult usati da resolveBets sono letterali espliciti e non prodotti da
// spinWheel, così un bug in spinWheel non può mascherare un bug nei payout (e viceversa).
const RED_7: SpinResult = { number: 7, color: 'red', isOdd: true, dozen: 1, column: 1 };
const BLACK_20: SpinResult = { number: 20, color: 'black', isOdd: false, dozen: 2, column: 2 };
const RED_36: SpinResult = { number: 36, color: 'red', isOdd: false, dozen: 3, column: 3 };
const ZERO: SpinResult = { number: 0, color: 'green', isOdd: false, dozen: null, column: null };

/**
 * Rende spinWheel deterministico: ogni chiamata a Math.random restituisce il valore che
 * fa uscire il numero successivo della sequenza. `(n + 0.5) / 37` evita gli errori di
 * arrotondamento in virgola mobile di `n / 37`. Esaurita la sequenza, ripete l'ultimo numero.
 */
function mockSpins(numbers: number[]) {
  let index = 0;
  return vi.spyOn(Math, 'random').mockImplementation(() => {
    const n = numbers[Math.min(index, numbers.length - 1)];
    index++;
    return (n + 0.5) / 37;
  });
}

/** Strategia deterministica che punta sempre lo stesso importo sullo stesso tipo. */
function flatBetStrategy(bets: Bet[]): Strategy {
  return {
    name: 'flat',
    description: 'punta sempre le stesse fiches',
    getBets: () => bets,
  };
}

function makeRun(overrides: Partial<SimulationResult>): SimulationResult {
  return {
    records: [],
    finalBankroll: 100,
    totalSpins: 10,
    netProfit: 0,
    maxDrawdown: 0,
    winRate: 0.5,
    stopReason: 'max_spins',
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

// --- resolveBets --------------------------------------------------------

describe('resolveBets', () => {
  it('paga 35:1 la puntata su numero singolo vincente', () => {
    expect(resolveBets([{ type: { kind: 'straight', number: 7 }, amount: 2 }], RED_7)).toBe(70);
  });

  it('perde la puntata su numero singolo sbagliato', () => {
    expect(resolveBets([{ type: { kind: 'straight', number: 8 }, amount: 2 }], RED_7)).toBe(-2);
  });

  it('paga 1:1 rosso e nero', () => {
    expect(resolveBets([{ type: { kind: 'red' }, amount: 10 }], RED_7)).toBe(10);
    expect(resolveBets([{ type: { kind: 'red' }, amount: 10 }], BLACK_20)).toBe(-10);
    expect(resolveBets([{ type: { kind: 'black' }, amount: 10 }], BLACK_20)).toBe(10);
    expect(resolveBets([{ type: { kind: 'black' }, amount: 10 }], RED_7)).toBe(-10);
  });

  it('paga 1:1 pari e dispari', () => {
    expect(resolveBets([{ type: { kind: 'odd' }, amount: 5 }], RED_7)).toBe(5);
    expect(resolveBets([{ type: { kind: 'even' }, amount: 5 }], RED_7)).toBe(-5);
    expect(resolveBets([{ type: { kind: 'even' }, amount: 5 }], BLACK_20)).toBe(5);
    expect(resolveBets([{ type: { kind: 'odd' }, amount: 5 }], BLACK_20)).toBe(-5);
  });

  it('paga 1:1 manque (1-18) e passe (19-36)', () => {
    expect(resolveBets([{ type: { kind: 'low' }, amount: 4 }], RED_7)).toBe(4);
    expect(resolveBets([{ type: { kind: 'high' }, amount: 4 }], RED_7)).toBe(-4);
    expect(resolveBets([{ type: { kind: 'high' }, amount: 4 }], BLACK_20)).toBe(4);
    expect(resolveBets([{ type: { kind: 'low' }, amount: 4 }], BLACK_20)).toBe(-4);
  });

  it('paga 2:1 le dozzine', () => {
    expect(resolveBets([{ type: { kind: 'dozen', group: 1 }, amount: 3 }], RED_7)).toBe(6);
    expect(resolveBets([{ type: { kind: 'dozen', group: 2 }, amount: 3 }], BLACK_20)).toBe(6);
    expect(resolveBets([{ type: { kind: 'dozen', group: 3 }, amount: 3 }], RED_36)).toBe(6);
    expect(resolveBets([{ type: { kind: 'dozen', group: 3 }, amount: 3 }], RED_7)).toBe(-3);
  });

  it('paga 2:1 le colonne', () => {
    expect(resolveBets([{ type: { kind: 'column', group: 1 }, amount: 3 }], RED_7)).toBe(6);
    expect(resolveBets([{ type: { kind: 'column', group: 2 }, amount: 3 }], BLACK_20)).toBe(6);
    expect(resolveBets([{ type: { kind: 'column', group: 3 }, amount: 3 }], RED_36)).toBe(6);
    expect(resolveBets([{ type: { kind: 'column', group: 1 }, amount: 3 }], BLACK_20)).toBe(-3);
  });

  it('con lo 0 perdono sia pari sia dispari', () => {
    expect(resolveBets([{ type: { kind: 'even' }, amount: 10 }], ZERO)).toBe(-10);
    expect(resolveBets([{ type: { kind: 'odd' }, amount: 10 }], ZERO)).toBe(-10);
  });

  it('con lo 0 perdono tutte le puntate esterne', () => {
    const outside: Bet[] = [
      { type: { kind: 'red' }, amount: 1 },
      { type: { kind: 'black' }, amount: 1 },
      { type: { kind: 'low' }, amount: 1 },
      { type: { kind: 'high' }, amount: 1 },
      { type: { kind: 'dozen', group: 1 }, amount: 1 },
      { type: { kind: 'column', group: 1 }, amount: 1 },
    ];
    expect(resolveBets(outside, ZERO)).toBe(-6);
  });

  it('con lo 0 paga la puntata diretta sullo 0', () => {
    expect(resolveBets([{ type: { kind: 'straight', number: 0 }, amount: 1 }], ZERO)).toBe(35);
  });

  it('somma il profitto netto di più puntate nello stesso giro', () => {
    const bets: Bet[] = [
      { type: { kind: 'red' }, amount: 10 },   // vince +10
      { type: { kind: 'even' }, amount: 10 },  // perde -10
      { type: { kind: 'dozen', group: 1 }, amount: 5 }, // vince +10
    ];
    expect(resolveBets(bets, RED_7)).toBe(10);
  });

  it('restituisce 0 se non ci sono puntate', () => {
    expect(resolveBets([], RED_7)).toBe(0);
  });

  it('lancia InvalidBetError su amount === 0', () => {
    expect(() => resolveBets([{ type: { kind: 'red' }, amount: 0 }], RED_7)).toThrow(InvalidBetError);
  });

  it('lancia InvalidBetError su amount negativo', () => {
    expect(() => resolveBets([{ type: { kind: 'red' }, amount: -5 }], RED_7)).toThrow(InvalidBetError);
  });
});

// --- spinWheel ----------------------------------------------------------

describe('spinWheel', () => {
  // Numeri rossi della roulette europea, ricopiati qui apposta: il test deve essere una
  // fonte di verità indipendente da quella del motore.
  const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  const ALL_NUMBERS = Array.from({ length: 37 }, (_, n) => n);

  it.each(ALL_NUMBERS)('classifica correttamente il numero %i', (n) => {
    mockSpins([n]);
    const result = spinWheel();

    const expectedColor = n === 0 ? 'green' : RED_NUMBERS.includes(n) ? 'red' : 'black';
    const expectedDozen = n === 0 ? null : Math.ceil(n / 12);
    const expectedColumn = n === 0 ? null : ((n - 1) % 3) + 1;

    expect(result.number).toBe(n);
    expect(result.color).toBe(expectedColor);
    expect(result.isOdd).toBe(n !== 0 && n % 2 === 1);
    expect(result.dozen).toBe(expectedDozen);
    expect(result.column).toBe(expectedColumn);
  });

  it('resta nell\'intervallo 0-36 con i valori estremi di Math.random', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(spinWheel().number).toBe(0);
    vi.spyOn(Math, 'random').mockReturnValue(0.999999999);
    expect(spinWheel().number).toBe(36);
  });
});

// --- runSimulation ------------------------------------------------------

describe('runSimulation', () => {
  const betRed10 = flatBetStrategy([{ type: { kind: 'red' }, amount: 10 }]);

  it('si ferma per rovina quando il bankroll arriva a 0', () => {
    mockSpins([20]); // nero: la puntata sul rosso perde sempre
    const result = runSimulation(betRed10, {
      initialBankroll: 10,
      maxSpins: 50,
      targetBankroll: 0,
    });

    expect(result.stopReason).toBe('ruin');
    expect(result.finalBankroll).toBe(0);
    expect(result.totalSpins).toBe(1);
    expect(result.netProfit).toBe(-10);
  });

  it('si ferma al raggiungimento del target', () => {
    mockSpins([7]); // rosso: la puntata sul rosso vince sempre
    const result = runSimulation(betRed10, {
      initialBankroll: 100,
      maxSpins: 50,
      targetBankroll: 110,
    });

    expect(result.stopReason).toBe('target_reached');
    expect(result.finalBankroll).toBe(110);
    expect(result.totalSpins).toBe(1);
  });

  it('si ferma al numero massimo di spin', () => {
    mockSpins([7, 20, 7, 20, 7]);
    const result = runSimulation(betRed10, {
      initialBankroll: 1000,
      maxSpins: 5,
      targetBankroll: 0,
    });

    expect(result.stopReason).toBe('max_spins');
    expect(result.totalSpins).toBe(5);
    expect(result.records).toHaveLength(5);
  });

  it('ignora il target quando targetBankroll è 0', () => {
    mockSpins([7]);
    const result = runSimulation(betRed10, {
      initialBankroll: 100,
      maxSpins: 3,
      targetBankroll: 0,
    });

    expect(result.stopReason).toBe('max_spins');
    expect(result.finalBankroll).toBe(130);
  });

  it('rifiuta le puntate che superano il bankroll e salta il giro', () => {
    const randomSpy = mockSpins([7]);
    const tooBig = flatBetStrategy([{ type: { kind: 'red' }, amount: 1000 }]);

    const result = runSimulation(tooBig, {
      initialBankroll: 100,
      maxSpins: 5,
      targetBankroll: 0,
    });

    expect(result.totalSpins).toBe(0);
    expect(result.records).toHaveLength(0);
    expect(result.finalBankroll).toBe(100);
    expect(result.stopReason).toBe('max_spins');
    // Il giro è saltato prima della ruota: spinWheel non è mai stato chiamato.
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it('accetta una puntata pari esattamente al bankroll', () => {
    mockSpins([7]);
    const allIn = flatBetStrategy([{ type: { kind: 'red' }, amount: 100 }]);

    const result = runSimulation(allIn, {
      initialBankroll: 100,
      maxSpins: 1,
      targetBankroll: 0,
    });

    expect(result.totalSpins).toBe(1);
    expect(result.finalBankroll).toBe(200);
  });

  it('salta il giro quando la strategia non punta nulla', () => {
    const randomSpy = mockSpins([7]);
    const noBets = flatBetStrategy([]);

    const result = runSimulation(noBets, {
      initialBankroll: 100,
      maxSpins: 5,
      targetBankroll: 0,
    });

    expect(result.totalSpins).toBe(0);
    expect(result.finalBankroll).toBe(100);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it('calcola maxDrawdown come distanza picco-valle su una sequenza nota', () => {
    // rosso, rosso, nero, nero, rosso → 110, 120, 110, 100, 110
    // picco 120, valle successiva 100 → drawdown massimo 20
    mockSpins([7, 7, 20, 20, 7]);
    const result = runSimulation(betRed10, {
      initialBankroll: 100,
      maxSpins: 5,
      targetBankroll: 0,
    });

    expect(result.records.map((r) => r.bankrollAfter)).toEqual([110, 120, 110, 100, 110]);
    expect(result.maxDrawdown).toBe(20);
    expect(result.netProfit).toBe(10);
    expect(result.winRate).toBeCloseTo(0.6);
  });

  it('non registra drawdown se il bankroll non scende mai', () => {
    mockSpins([7]);
    const result = runSimulation(betRed10, {
      initialBankroll: 100,
      maxSpins: 3,
      targetBankroll: 0,
    });

    expect(result.maxDrawdown).toBe(0);
  });

  it('passa alla strategia bankroll, storico e puntate dei giri precedenti', () => {
    mockSpins([7, 20]);
    const seen: StrategyContext[] = [];
    const spy: Strategy = {
      name: 'spia',
      description: 'registra il contesto ricevuto',
      getBets: (context) => {
        seen.push(context);
        return [{ type: { kind: 'red' }, amount: 10 }];
      },
    };

    runSimulation(spy, { initialBankroll: 100, maxSpins: 2, targetBankroll: 0 });

    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatchObject({ bankroll: 100, previousBankroll: null, history: [] });
    expect(seen[1].bankroll).toBe(110);
    expect(seen[1].previousBankroll).toBe(100);
    expect(seen[1].history[0].number).toBe(7);          // indice 0 = giro più recente
    expect(seen[1].sessionBets[0].won).toBe(true);
    expect(seen[1].initialBankroll).toBe(100);
  });
});

// --- computeMultiRunResult ---------------------------------------------

describe('computeMultiRunResult', () => {
  // Set costruito a mano: 10 run con bankroll finali 0, 50, 100, ... 450.
  const finalBankrolls = [0, 50, 100, 150, 200, 250, 300, 350, 400, 450];
  const runs: SimulationResult[] = finalBankrolls.map((finalBankroll) =>
    makeRun({
      finalBankroll,
      netProfit: finalBankroll - 100,
      stopReason:
        finalBankroll === 0 ? 'ruin' : finalBankroll >= 400 ? 'target_reached' : 'max_spins',
    })
  );

  it('calcola ruinRate e targetRate come frazioni delle run', () => {
    const stats = computeMultiRunResult(runs);
    expect(stats.ruinRate).toBeCloseTo(0.1);   // 1 run su 10
    expect(stats.targetRate).toBeCloseTo(0.2); // 2 run su 10
  });

  it('calcola media e mediana del bankroll finale', () => {
    const stats = computeMultiRunResult(runs);
    expect(stats.meanFinalBankroll).toBeCloseTo(225);
    // lunghezza pari → media dei due valori centrali (200 e 250)
    expect(stats.medianFinalBankroll).toBeCloseTo(225);
  });

  it('calcola i percentili p10 e p90 per interpolazione lineare', () => {
    const stats = computeMultiRunResult(runs);
    // idx = 0.10 * 9 = 0.9 → 0 + (50 - 0) * 0.9 = 45
    expect(stats.p10FinalBankroll).toBeCloseTo(45);
    // idx = 0.90 * 9 = 8.1 → 400 + (450 - 400) * 0.1 = 405
    expect(stats.p90FinalBankroll).toBeCloseTo(405);
  });

  it('usa il valore centrale come mediana con un numero dispari di run', () => {
    const odd = [10, 30, 20].map((finalBankroll) => makeRun({ finalBankroll }));
    expect(computeMultiRunResult(odd).medianFinalBankroll).toBe(20);
  });

  it('gestisce il caso di una sola run', () => {
    const stats = computeMultiRunResult([makeRun({ finalBankroll: 42, stopReason: 'ruin' })]);
    expect(stats.medianFinalBankroll).toBe(42);
    expect(stats.p10FinalBankroll).toBe(42);
    expect(stats.p90FinalBankroll).toBe(42);
    expect(stats.ruinRate).toBe(1);
    expect(stats.targetRate).toBe(0);
  });

  it('calcola le mediane di netProfit, maxDrawdown e winRate', () => {
    const sample = [
      makeRun({ netProfit: -50, maxDrawdown: 80, winRate: 0.2 }),
      makeRun({ netProfit: 10, maxDrawdown: 20, winRate: 0.5 }),
      makeRun({ netProfit: 100, maxDrawdown: 40, winRate: 0.9 }),
    ];
    const stats = computeMultiRunResult(sample);
    expect(stats.medianNetProfit).toBe(10);
    expect(stats.medianMaxDrawdown).toBe(40);
    expect(stats.medianWinRate).toBeCloseTo(0.5);
  });

  it('conserva le run originali nel risultato', () => {
    expect(computeMultiRunResult(runs).runs).toHaveLength(10);
  });

  it('lancia un errore se non ci sono run', () => {
    expect(() => computeMultiRunResult([])).toThrow();
  });
});
