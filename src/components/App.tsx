// src/components/App.tsx
// MODIFIED 2026-04-25: added multi-run (Monte Carlo) state and handler
// MODIFIED 2026-09-01: config derivato da baseConfig + maxSpins (era un useEffect di sincronizzazione)
import { useState, useCallback, useRef, useMemo } from 'react';
import { Sidebar } from './Sidebar/Sidebar';
import { EditorPanel } from './EditorPanel/EditorPanel';
import { SimulationPanel } from './SimulationPanel/SimulationPanel';
import { AnalyticsPanel } from './AnalyticsPanel/AnalyticsPanel';
import { compileStrategy, isCompileError, type CompileError } from '../engine/strategyRunner';
import {
  spinWheel,
  resolveBets,
  runSimulation,
  computeMultiRunResult,
  type SimulationConfig,
  type SimulationResult,
  type MultiRunResult,
  type SpinRecord,
} from '../engine/rouletteEngine';
// MODIFIED 2026-04-24: added liveRecords for real-time P&L chart update during animated simulation
import { loadStrategies, saveStrategy, deleteStrategy, updateStrategy, type SavedStrategy } from '../store/strategyStore';
import type { Strategy, StrategyContext, SpinResult, SpinBets } from '../types/strategy';
import type { SimSpeed } from './SimulationPanel/SpinControls';
import { MARTINGALE_CODE } from '../examples/martingaleCode';
import styles from './App.module.css';

const DEFAULT_CONFIG: SimulationConfig = {
  initialBankroll: 1000,
  maxSpins: 500,
  targetBankroll: 0,
};

export function App() {
  const [code, setCode] = useState(MARTINGALE_CODE);
  const [strategies, setStrategies] = useState<SavedStrategy[]>(() => loadStrategies());
  const [activeStrategyId, setActiveStrategyId] = useState<string | null>(null);
  const [baseConfig, setBaseConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);

  const [compiledStrategy, setCompiledStrategy] = useState<Strategy | null>(null);
  const [compileError, setCompileError] = useState<CompileError | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);

  // Stato simulazione singola
  const [lastRecord, setLastRecord] = useState<SpinRecord | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [currentBankroll, setCurrentBankroll] = useState(DEFAULT_CONFIG.initialBankroll);
  const [finalResult, setFinalResult] = useState<SimulationResult | null>(null);
  const [liveRecords, setLiveRecords] = useState<SpinRecord[]>([]);

  // Stato multi-run
  const [numRuns, setNumRuns] = useState(100);
  const [isMultiRunning, setIsMultiRunning] = useState(false);
  const [multiRunResult, setMultiRunResult] = useState<MultiRunResult | null>(null);

  const [speed, setSpeed] = useState<SimSpeed>('medium');
  const [maxSpins, setMaxSpins] = useState(DEFAULT_CONFIG.maxSpins);

  // DECISION: `config` è derivato da baseConfig + maxSpins invece di essere tenuto in sync
  // con un useEffect. maxSpins si modifica da due punti (SpinControls e il pannello di
  // configurazione): derivarlo tiene allineate le due sorgenti senza un render di rimbalzo.
  const config: SimulationConfig = useMemo(
    () => ({ ...baseConfig, maxSpins }),
    [baseConfig, maxSpins]
  );

  // Refs per simulazione in background
  const stopRef = useRef(false);
  const strategyRef = useRef<Strategy | null>(null);
  const simulationStateRef = useRef<{
    bankroll: number;
    previousBankroll: number | null;
    history: SpinResult[];
    sessionBets: SpinBets[];
    records: SpinRecord[];
    spinIndex: number;
  } | null>(null);

  // Compila la strategia
  async function handleRun() {
    setIsCompiling(true);
    setCompileError(null);

    const result = await compileStrategy(code);
    setIsCompiling(false);

    if (isCompileError(result)) {
      setCompileError(result);
      setCompiledStrategy(null);
      return;
    }

    setCompiledStrategy(result);
    strategyRef.current = result;
    // Reset simulazione precedente
    resetSimulation(config.initialBankroll);
  }

  function resetSimulation(initialBankroll: number) {
    stopRef.current = true;
    setLastRecord(null);
    setCurrentBankroll(initialBankroll);
    setFinalResult(null);
    setLiveRecords([]);
    simulationStateRef.current = {
      bankroll: initialBankroll,
      previousBankroll: null,
      history: [],
      sessionBets: [],
      records: [],
      spinIndex: 0,
    };
  }

  // Spin singolo
  const handleSingleSpin = useCallback(async () => {
    const strategy = strategyRef.current ?? compiledStrategy;
    if (!strategy) return;

    const state = simulationStateRef.current ?? {
      bankroll: config.initialBankroll,
      previousBankroll: null,
      history: [],
      sessionBets: [] as SpinBets[],
      records: [],
      spinIndex: 0,
    };
    simulationStateRef.current = state;

    if (state.bankroll <= 0) return;

    const context: StrategyContext = {
      bankroll: state.bankroll,
      initialBankroll: config.initialBankroll,
      previousBankroll: state.previousBankroll,
      history: [...state.history],
      sessionBets: [...state.sessionBets],
    };

    const bets = strategy.getBets(context);
    if (bets.length === 0) return;

    const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);
    if (totalBet > state.bankroll) return;

    const result = spinWheel();
    const profit = resolveBets(bets, result);
    state.previousBankroll = state.bankroll;
    state.bankroll += profit;

    state.history.unshift(result);
    state.sessionBets.unshift({ bets, won: profit > 0 });

    const record: SpinRecord = {
      spinIndex: state.spinIndex++,
      result,
      bets,
      profit,
      bankrollAfter: state.bankroll,
    };
    state.records.push(record);

    setLastRecord(record);
    setCurrentBankroll(state.bankroll);
    setLiveRecords([...state.records]);
  }, [compiledStrategy, config.initialBankroll]);

  // Simulazione completa con velocità variabile
  const handleSimulate = useCallback(async () => {
    const strategy = strategyRef.current ?? compiledStrategy;
    if (!strategy) return;

    // Cattura in una costante non-null per usarla nelle funzioni annidate
    const localStrategy = strategy;

    stopRef.current = false;
    setIsRunning(true);

    // Inizia da zero o continua dallo stato corrente
    const state = simulationStateRef.current ?? {
      bankroll: config.initialBankroll,
      previousBankroll: null as number | null,
      history: [],
      sessionBets: [] as SpinBets[],
      records: [],
      spinIndex: 0,
    };
    simulationStateRef.current = state;

    const currentMaxSpins = maxSpins;

    if (speed === 'instant') {
      // Modalità istantanea: esegui tutto sincronamente
      let peakBankroll = state.bankroll;
      let maxDrawdown = 0;
      let winsCount = 0;

      for (let i = 0; i < currentMaxSpins; i++) {
        if (stopRef.current) break;
        if (state.bankroll <= 0) break;
        if (config.targetBankroll > 0 && state.bankroll >= config.targetBankroll) break;

        const context: StrategyContext = {
          bankroll: state.bankroll,
          initialBankroll: config.initialBankroll,
          previousBankroll: state.previousBankroll,
          history: [...state.history],
          sessionBets: [...state.sessionBets],
        };

        const bets = localStrategy.getBets(context);
        if (bets.length === 0) continue;

        const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);
        if (totalBet > state.bankroll) continue;

        const result = spinWheel();
        const profit = resolveBets(bets, result);
        state.previousBankroll = state.bankroll;
        state.bankroll += profit;

        if (state.bankroll > peakBankroll) peakBankroll = state.bankroll;
        const drawdown = peakBankroll - state.bankroll;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
        if (profit > 0) winsCount++;

        state.history.unshift(result);
        state.sessionBets.unshift({ bets, won: profit > 0 });

        const record: SpinRecord = {
          spinIndex: state.spinIndex++,
          result,
          bets,
          profit,
          bankrollAfter: state.bankroll,
        };
        state.records.push(record);
      }

      const totalSpins = state.records.length;
      const simResult: SimulationResult = {
        records: [...state.records],
        finalBankroll: state.bankroll,
        totalSpins,
        netProfit: state.bankroll - config.initialBankroll,
        maxDrawdown,
        winRate: totalSpins > 0 ? winsCount / totalSpins : 0,
        stopReason: state.bankroll <= 0 ? 'ruin' :
          (config.targetBankroll > 0 && state.bankroll >= config.targetBankroll) ? 'target_reached' : 'max_spins',
      };

      setLastRecord(state.records[state.records.length - 1] ?? null);
      setCurrentBankroll(state.bankroll);
      setLiveRecords([...state.records]);
      setFinalResult(simResult);
      setIsRunning(false);
    } else {
      // Modalità animata: un tick alla volta con delay
      const delay = speed === 'slow' ? 1000 : 200;

      async function tick() {
        if (!simulationStateRef.current) return;
        const s = simulationStateRef.current;

        if (
          stopRef.current ||
          s.bankroll <= 0 ||
          (config.targetBankroll > 0 && s.bankroll >= config.targetBankroll) ||
          s.spinIndex >= currentMaxSpins
        ) {
          const totalSpins = s.records.length;
          let peakBankroll = config.initialBankroll;
          let maxDrawdown = 0;
          let winsCount = 0;

          for (const r of s.records) {
            if (r.bankrollAfter > peakBankroll) peakBankroll = r.bankrollAfter;
            const drawdown = peakBankroll - r.bankrollAfter;
            if (drawdown > maxDrawdown) maxDrawdown = drawdown;
            if (r.profit > 0) winsCount++;
          }

          const simResult: SimulationResult = {
            records: [...s.records],
            finalBankroll: s.bankroll,
            totalSpins,
            netProfit: s.bankroll - config.initialBankroll,
            maxDrawdown,
            winRate: totalSpins > 0 ? winsCount / totalSpins : 0,
            stopReason: s.bankroll <= 0 ? 'ruin' :
              (config.targetBankroll > 0 && s.bankroll >= config.targetBankroll) ? 'target_reached' : 'max_spins',
          };
          setFinalResult(simResult);
          setIsRunning(false);
          return;
        }

        const context: StrategyContext = {
          bankroll: s.bankroll,
          initialBankroll: config.initialBankroll,
          previousBankroll: s.previousBankroll,
          history: [...s.history],
          sessionBets: [...s.sessionBets],
        };

        const bets = localStrategy.getBets(context);
        if (bets.length > 0) {
          const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);
          if (totalBet <= s.bankroll) {
            const result = spinWheel();
            const profit = resolveBets(bets, result);
            s.previousBankroll = s.bankroll;
            s.bankroll += profit;

            s.history.unshift(result);
            s.sessionBets.unshift({ bets, won: profit > 0 });

            const record: SpinRecord = {
              spinIndex: s.spinIndex++,
              result,
              bets,
              profit,
              bankrollAfter: s.bankroll,
            };
            s.records.push(record);

            setLastRecord(record);
            setCurrentBankroll(s.bankroll);
            setLiveRecords([...s.records]);
          }
        }

        setTimeout(tick, delay);
      }

      setTimeout(tick, 0);
    }
  }, [compiledStrategy, config, maxSpins, speed]);

  function handleStop() {
    stopRef.current = true;
    setIsRunning(false);
  }

  // Multi-run: esegue N simulazioni istantanee indipendenti e calcola statistiche aggregate
  const handleMultiRun = useCallback(async () => {
    const strategy = strategyRef.current ?? compiledStrategy;
    if (!strategy) return;

    const localStrategy = strategy;
    const localConfig = config;
    const localNumRuns = numRuns;

    setIsMultiRunning(true);

    // Wrap in setTimeout(0) per non bloccare il browser prima di avviare il loop
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        const results: SimulationResult[] = [];
        for (let i = 0; i < localNumRuns; i++) {
          results.push(runSimulation(localStrategy, localConfig));
        }
        setMultiRunResult(computeMultiRunResult(results));
        resolve();
      }, 0);
    });

    setIsMultiRunning(false);
  }, [compiledStrategy, config, numRuns]);

  function handleSave() {
    if (!code.trim()) return;

    // Estrai il nome dalla strategia compilata o usa un default
    const name = compiledStrategy?.name ?? 'Strategia senza nome';
    const description = compiledStrategy?.description ?? '';

    if (activeStrategyId) {
      updateStrategy(activeStrategyId, { name, description, code });
    } else {
      const saved = saveStrategy({ name, description, code });
      setActiveStrategyId(saved.id);
    }
    setStrategies(loadStrategies());
  }

  function handleLoadPreset(presetCode: string) {
    setCode(presetCode);
    setActiveStrategyId(null); // preset non appartengono a localStorage
    setCompiledStrategy(null);
    setCompileError(null);
    resetSimulation(config.initialBankroll);
  }

  function handleReset() {
    setCode(MARTINGALE_CODE);
    setCompiledStrategy(null);
    setCompileError(null);
    setActiveStrategyId(null);
    resetSimulation(config.initialBankroll);
  }

  function handleLoadStrategy(strategy: SavedStrategy) {
    setCode(strategy.code);
    setActiveStrategyId(strategy.id);
    setCompiledStrategy(null);
    setCompileError(null);
    resetSimulation(config.initialBankroll);
  }

  function handleDeleteStrategy(id: string) {
    deleteStrategy(id);
    setStrategies(loadStrategies());
    if (activeStrategyId === id) {
      setActiveStrategyId(null);
    }
  }

  function handleDuplicateStrategy(strategy: SavedStrategy) {
    saveStrategy({
      name: `${strategy.name} (copia)`,
      description: strategy.description,
      code: strategy.code,
    });
    setStrategies(loadStrategies());
  }

  function handleRenameStrategy(id: string, name: string) {
    updateStrategy(id, { name });
    setStrategies(loadStrategies());
  }

  function handleConfigChange(newConfig: SimulationConfig) {
    setBaseConfig(newConfig);
    setMaxSpins(newConfig.maxSpins);
    resetSimulation(newConfig.initialBankroll);
  }

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Roulette Simulator</h1>
        <span className={styles.subtitle}>Scrivi e testa strategie di betting in TypeScript</span>
      </header>
      <div className={styles.layout}>
        <Sidebar
          strategies={strategies}
          activeStrategyId={activeStrategyId}
          onLoadStrategy={handleLoadStrategy}
          onDeleteStrategy={handleDeleteStrategy}
          onDuplicateStrategy={handleDuplicateStrategy}
          onRenameStrategy={handleRenameStrategy}
          onLoadPreset={handleLoadPreset}
          config={config}
          onConfigChange={handleConfigChange}
        />
        <main className={styles.main}>
          <div className={styles.editorColumn}>
            <EditorPanel
              code={code}
              onCodeChange={setCode}
              onRun={handleRun}
              onSave={handleSave}
              onReset={handleReset}
              isCompiling={isCompiling}
              compileError={compileError}
            />
          </div>
          <div className={styles.rightColumn}>
            <SimulationPanel
              lastRecord={lastRecord}
              isRunning={isRunning}
              isMultiRunning={isMultiRunning}
              hasStrategy={compiledStrategy !== null}
              onSingleSpin={handleSingleSpin}
              onSimulate={handleSimulate}
              onStop={handleStop}
              onMultiRun={handleMultiRun}
              speed={speed}
              onSpeedChange={setSpeed}
              maxSpins={maxSpins}
              onMaxSpinsChange={setMaxSpins}
              numRuns={numRuns}
              onNumRunsChange={setNumRuns}
            />
            <AnalyticsPanel
              result={finalResult}
              initialBankroll={config.initialBankroll}
              targetBankroll={config.targetBankroll}
              currentBankroll={currentBankroll}
              liveRecords={liveRecords}
              multiRunResult={multiRunResult}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
