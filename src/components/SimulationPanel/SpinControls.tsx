// src/components/SimulationPanel/SpinControls.tsx
// MODIFIED 2026-04-25: added multi-run button and numRuns input
import { Play, StepForward, Square, Layers } from 'lucide-react';
import styles from './SpinControls.module.css';

export type SimSpeed = 'instant' | 'slow' | 'medium';

interface SpinControlsProps {
  onSingleSpin: () => void;
  onSimulate: () => void;
  onStop: () => void;
  onMultiRun: () => void;
  isRunning: boolean;
  isMultiRunning: boolean;
  hasStrategy: boolean;
  speed: SimSpeed;
  onSpeedChange: (speed: SimSpeed) => void;
  maxSpins: number;
  onMaxSpinsChange: (n: number) => void;
  numRuns: number;
  onNumRunsChange: (n: number) => void;
}

export function SpinControls({
  onSingleSpin,
  onSimulate,
  onStop,
  onMultiRun,
  isRunning,
  isMultiRunning,
  hasStrategy,
  speed,
  onSpeedChange,
  maxSpins,
  onMaxSpinsChange,
  numRuns,
  onNumRunsChange,
}: SpinControlsProps) {
  const busy = isRunning || isMultiRunning;

  return (
    <div className={styles.container}>
      <div className={styles.row}>
        <button
          className={styles.btn}
          onClick={onSingleSpin}
          disabled={!hasStrategy || busy}
          title="Spin singolo"
        >
          <StepForward size={16} />
          <span>1 Spin</span>
        </button>

        <button
          className={`${styles.btn} ${styles.primary}`}
          onClick={onSimulate}
          disabled={!hasStrategy || busy}
          title={`Simula ${maxSpins} spin`}
        >
          <Play size={16} />
          <span>Simula</span>
        </button>

        <button
          className={`${styles.btn} ${styles.multiRun}`}
          onClick={onMultiRun}
          disabled={!hasStrategy || busy}
          title={`Esegui ${numRuns} simulazioni indipendenti`}
        >
          <Layers size={16} />
          <span>{isMultiRunning ? 'Calcolo...' : `×${numRuns}`}</span>
        </button>

        {(isRunning || isMultiRunning) && (
          <button
            className={`${styles.btn} ${styles.danger}`}
            onClick={onStop}
            title="Stop simulazione"
          >
            <Square size={16} />
            <span>Stop</span>
          </button>
        )}
      </div>

      <div className={styles.options}>
        <label className={styles.optionLabel}>
          <span>Max spin</span>
          <input
            type="number"
            className={styles.numberInput}
            value={maxSpins}
            min={1}
            max={10000}
            onChange={(e) =>
              onMaxSpinsChange(Math.max(1, Math.min(10000, parseInt(e.target.value) || 1)))
            }
            disabled={busy}
          />
        </label>

        <label className={styles.optionLabel}>
          <span>N run</span>
          <input
            type="number"
            className={styles.numberInput}
            value={numRuns}
            min={2}
            max={10000}
            onChange={(e) =>
              onNumRunsChange(Math.max(2, Math.min(10000, parseInt(e.target.value) || 2)))
            }
            disabled={busy}
          />
        </label>

        <label className={styles.optionLabel}>
          <span>Velocità</span>
          <select
            className={styles.select}
            value={speed}
            onChange={(e) => onSpeedChange(e.target.value as SimSpeed)}
            disabled={busy}
          >
            <option value="instant">Istantanea</option>
            <option value="medium">Media (5/s)</option>
            <option value="slow">Lenta (1/s)</option>
          </select>
        </label>
      </div>
    </div>
  );
}
