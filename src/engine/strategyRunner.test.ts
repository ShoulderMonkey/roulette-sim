// src/engine/strategyRunner.test.ts
// ADDED 2026-09-01: suite di test del compilatore/sandbox delle strategie — richiesta: "Suite di test sul motore"

import { describe, it, expect, afterEach, vi } from 'vitest';
import type { StrategyContext } from '../types/strategy';
import { compileStrategy, isCompileError, type CompileError } from './strategyRunner';

// --- Helper -------------------------------------------------------------

const EMPTY_CONTEXT: StrategyContext = {
  bankroll: 100,
  initialBankroll: 100,
  previousBankroll: null,
  history: [],
  sessionBets: [],
};

/** Compila e fallisce il test se il risultato è un CompileError (restringe il tipo). */
async function compileOk(code: string) {
  const result = await compileStrategy(code);
  if (isCompileError(result)) {
    throw new Error(`compilazione fallita: [${result.type}] ${result.message}`);
  }
  return result;
}

/** Compila e fallisce il test se la compilazione è riuscita (restringe il tipo). */
async function compileFail(code: string): Promise<CompileError> {
  const result = await compileStrategy(code);
  if (!isCompileError(result)) {
    throw new Error(`la compilazione doveva fallire, ha prodotto la strategia "${result.name}"`);
  }
  return result;
}

afterEach(() => {
  vi.restoreAllMocks();
});

// --- Violazioni del contratto ------------------------------------------

describe('compileStrategy — violazioni del contratto', () => {
  it('segnala un errore di tipo contract se manca l\'export', async () => {
    const error = await compileFail(`
      const strategy = {
        name: "Senza export",
        description: "Non viene mai esportata",
        getBets() { return []; }
      };
    `);

    expect(error.type).toBe('contract');
  });

  it('segnala un errore di tipo contract se name è una stringa vuota', async () => {
    const error = await compileFail(`
      export default {
        name: "",
        description: "Nome vuoto",
        getBets() { return []; }
      };
    `);

    expect(error.type).toBe('contract');
    expect(error.message).toContain('name');
  });

  it('segnala un errore di tipo contract se name non è una stringa', async () => {
    const error = await compileFail(`
      export default {
        name: 42,
        description: "Nome non stringa",
        getBets() { return []; }
      };
    `);

    expect(error.type).toBe('contract');
  });

  it('segnala un errore di tipo contract se manca getBets', async () => {
    const error = await compileFail(`
      export default {
        name: "Senza getBets",
        description: "Non implementa il metodo richiesto"
      };
    `);

    expect(error.type).toBe('contract');
    expect(error.message).toContain('getBets');
  });

  it('segnala un errore di tipo contract se manca description', async () => {
    const error = await compileFail(`
      export default {
        name: "Senza descrizione",
        getBets() { return []; }
      };
    `);

    expect(error.type).toBe('contract');
    expect(error.message).toContain('description');
  });

  it('segnala un errore se il codice non esporta un oggetto', async () => {
    const error = await compileFail('export default 42;');
    expect(error.type).toBe('contract');
  });
});

// --- Strategia valida ---------------------------------------------------

describe('compileStrategy — strategia valida', () => {
  it('compila ed esegue una strategia scritta in TypeScript', async () => {
    const strategy = await compileOk(`
      const strategy: Strategy = {
        name: "Sempre rosso",
        description: "Punta 10 sul rosso ad ogni giro.",
        getBets(context) {
          if (context.bankroll < 10) return [];
          return [{ type: { kind: 'red' }, amount: 10 }];
        }
      };

      export default strategy;
    `);

    expect(strategy.name).toBe('Sempre rosso');
    expect(strategy.description).toBe('Punta 10 sul rosso ad ogni giro.');
    expect(strategy.getBets(EMPTY_CONTEXT)).toEqual([
      { type: { kind: 'red' }, amount: 10 },
    ]);
  });

  it('esegue la logica condizionale sul contesto ricevuto', async () => {
    const strategy = await compileOk(`
      export default {
        name: "Prudente",
        description: "Salta il giro se il bankroll è sotto la soglia.",
        getBets(context) {
          if (context.bankroll < 50) return [];
          return [{ type: { kind: 'black' }, amount: 5 }];
        }
      };
    `);

    expect(strategy.getBets({ ...EMPTY_CONTEXT, bankroll: 10 })).toEqual([]);
    expect(strategy.getBets({ ...EMPTY_CONTEXT, bankroll: 100 })).toHaveLength(1);
  });

  it('supporta anche module.exports oltre a export default', async () => {
    const strategy = await compileOk(`
      module.exports = {
        name: "CommonJS",
        description: "Esportata con module.exports",
        getBets() { return []; }
      };
    `);

    expect(strategy.name).toBe('CommonJS');
  });
});

// --- Isolamento dagli errori a runtime ---------------------------------

describe('compileStrategy — errori a runtime in getBets', () => {
  it('restituisce [] senza propagare quando getBets lancia un\'eccezione', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const strategy = await compileOk(`
      export default {
        name: "Esplosiva",
        description: "Lancia un'eccezione ad ogni giro",
        getBets() { throw new Error("boom"); }
      };
    `);

    expect(() => strategy.getBets(EMPTY_CONTEXT)).not.toThrow();
    expect(strategy.getBets(EMPTY_CONTEXT)).toEqual([]);
    expect(consoleError).toHaveBeenCalled();
  });

  it('restituisce [] quando getBets non restituisce un array', async () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const strategy = await compileOk(`
      export default {
        name: "Tipo sbagliato",
        description: "Restituisce un oggetto invece di un array",
        getBets() { return { type: { kind: 'red' }, amount: 10 }; }
      };
    `);

    expect(strategy.getBets(EMPTY_CONTEXT)).toEqual([]);
    expect(consoleWarn).toHaveBeenCalled();
  });

  it('restituisce [] quando getBets non restituisce nulla', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const strategy = await compileOk(`
      export default {
        name: "Muta",
        description: "Non restituisce nulla",
        getBets() {}
      };
    `);

    expect(strategy.getBets(EMPTY_CONTEXT)).toEqual([]);
  });

  it('mantiene la strategia usabile dopo un\'eccezione', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const strategy = await compileOk(`
      export default {
        name: "Intermittente",
        description: "Fallisce solo quando il bankroll è dispari",
        getBets(context) {
          if (context.bankroll % 2 !== 0) throw new Error("bankroll dispari");
          return [{ type: { kind: 'red' }, amount: 1 }];
        }
      };
    `);

    expect(strategy.getBets({ ...EMPTY_CONTEXT, bankroll: 101 })).toEqual([]);
    expect(strategy.getBets({ ...EMPTY_CONTEXT, bankroll: 100 })).toHaveLength(1);
  });
});

// --- Errori di sintassi -------------------------------------------------

describe('compileStrategy — errori di sintassi', () => {
  it('segnala un errore di tipo syntax su codice malformato', async () => {
    const error = await compileFail('export default { name: "Rotta", ');
    expect(error.type).toBe('syntax');
  });
});
