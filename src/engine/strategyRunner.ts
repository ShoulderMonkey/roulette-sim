// src/engine/strategyRunner.ts

import type { Strategy, StrategyContext, Bet } from '../types/strategy';

export type CompileError = {
  type: 'syntax' | 'runtime' | 'contract';
  message: string;
  line?: number;
};

export type CompileResult = Strategy | CompileError;

function isCompileError(result: CompileResult): result is CompileError {
  return 'type' in result && 'message' in result;
}

export { isCompileError };

/**
 * MODIFIED 2026-09-01: riformulata la descrizione dell'isolamento — richiesta:
 * "new Function con globali oscurate è un isolamento da accessi accidentali, non un
 * confine di sicurezza"
 *
 * Transpila il codice TypeScript dell'utente e lo esegue in uno scope isolato, tramite
 * new Function() con argomenti espliciti (mai `eval` diretto): il codice riceve solo
 * `exports` e `module`, e a runtime il solo StrategyContext.
 *
 * NON è un confine di sicurezza. Oscurare window/document/fetch/localStorage difende da
 * accessi accidentali — una strategia non tocca il DOM o le strategie salvate per sbaglio,
 * e una che lancia un'eccezione salta il giro invece di far cadere la simulazione — ma non
 * contiene codice ostile: chi vuole raggiungere il runtime ci arriva comunque. Non serve
 * che lo faccia: il codice eseguito è dell'utente stesso, gira in locale nel suo browser,
 * non c'è backend e nessun dato lascia la pagina.
 */
export async function compileStrategy(tsCode: string): Promise<CompileResult> {
  try {
    // Rimuovi le annotazioni di tipo TypeScript che non sono supportate da new Function
    // DECISION: usiamo una trasformazione minimale senza un transpiler completo,
    // rimuovendo le type annotations più comuni. Per TypeScript completo servirebbero
    // typescript o @babel/preset-typescript, ma vogliamo evitare dipendenze extra.
    // ADDED_DEP: nessuna — usiamo una regex-based stripping minimale

    const jsCode = transpileTypeScript(tsCode);

    // DECISION: new Function crea un nuovo scope in cui i globali elencati sotto sono
    // oscurati a undefined. Isolamento da accessi accidentali, non sandbox di sicurezza:
    // vedi il commento in testa a compileStrategy.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const factory = new Function(
      // Parametri disponibili nel codice utente
      'exports',
      'module',
      // Corpo della funzione
      `
      "use strict";
      // Oscura i globali di uso comune, così non finiscono in mano a una strategia per sbaglio
      const window = undefined;
      const document = undefined;
      const fetch = undefined;
      const localStorage = undefined;
      const sessionStorage = undefined;
      const XMLHttpRequest = undefined;
      const WebSocket = undefined;
      ${jsCode}
      // Supporta sia export default che module.exports
      if (typeof module.exports === 'object' && module.exports !== null) {
        return module.exports;
      }
      return exports.default || exports;
      `
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const exportsObj: Record<string, any> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const moduleObj: { exports: Record<string, any> } = { exports: exportsObj };

    const result: unknown = factory(exportsObj, moduleObj);

    // Valida il contratto Strategy
    if (!result || typeof result !== 'object') {
      return {
        type: 'contract',
        message: 'Il codice deve esportare un oggetto Strategy (export default strategy)',
      };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const candidate = result as Record<string, any>;

    if (typeof candidate.name !== 'string' || candidate.name.trim() === '') {
      return {
        type: 'contract',
        message: 'La strategy deve avere un campo "name" di tipo string non vuoto',
      };
    }

    if (typeof candidate.description !== 'string') {
      return {
        type: 'contract',
        message: 'La strategy deve avere un campo "description" di tipo string',
      };
    }

    if (typeof candidate.getBets !== 'function') {
      return {
        type: 'contract',
        message: 'La strategy deve implementare il metodo getBets(context: StrategyContext): Bet[]',
      };
    }

    // Wrappa getBets per gestire eccezioni runtime in modo sicuro
    const safeBetsGetter = (context: StrategyContext): Bet[] => {
      try {
        const bets = candidate.getBets(context);
        if (!Array.isArray(bets)) {
          console.warn('[strategyRunner] getBets non ha restituito un array, skip giro');
          return [];
        }
        return bets;
      } catch (err) {
        console.error('[strategyRunner] Eccezione in getBets:', err);
        return [];
      }
    };

    const strategy: Strategy = {
      name: candidate.name,
      description: candidate.description,
      getBets: safeBetsGetter,
    };

    return strategy;
  } catch (err) {
    if (err instanceof SyntaxError) {
      return {
        type: 'syntax',
        message: `Errore di sintassi: ${err.message}`,
      };
    }
    return {
      type: 'runtime',
      message: `Errore durante la compilazione: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * Transpiler TypeScript minimale basato su regex.
 * Rimuove le annotazioni di tipo più comuni per permettere l'esecuzione con new Function.
 * DECISION: una soluzione più robusta userebbe il compilatore TypeScript vero
 * (es. via monaco worker), ma per semplicità e per evitare dipendenze extra usiamo
 * questo approccio che copre i casi d'uso tipici delle strategie di roulette.
 */
function transpileTypeScript(tsCode: string): string {
  let js = tsCode;

  // Rimuovi import/export type
  js = js.replace(/^import\s+type\s+.*?;?\s*$/gm, '');
  js = js.replace(/^export\s+type\s+.*?;?\s*$/gm, '');
  js = js.replace(/^import\s+\{[^}]*\}\s+from\s+['"][^'"]*['"];?\s*$/gm, '');

  // Converti "export default X" in "module.exports = X"
  js = js.replace(/export\s+default\s+/g, 'module.exports = ');

  // Rimuovi type annotations nelle dichiarazioni di variabili: "const x: Type ="
  js = js.replace(/:\s*[A-Z][A-Za-z<>\[\]|,\s]*(?=\s*[=,;)\n])/g, '');

  // Rimuovi type assertions "as Type"
  js = js.replace(/\s+as\s+[A-Za-z<>\[\]|,\s]+/g, '');

  // Rimuovi tipi parametri funzione: "(param: Type)" → "(param)"
  js = js.replace(/(\w+)\s*:\s*[A-Za-z<>\[\]|,\s.]+(?=[,)])/g, '$1');

  // Rimuovi return type annotations: "): ReturnType {"
  js = js.replace(/\)\s*:\s*[A-Za-z<>\[\]|,\s]+\s*(?=\{)/g, ') ');

  return js;
}
