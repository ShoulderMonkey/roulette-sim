// src/components/SimulationPanel/SimulationPanel.tsx
// MODIFIED 2026-04-25: added multi-run props passthrough
import { RouletteWheel } from './RouletteWheel';
import { BetDisplay } from './BetDisplay';
import { SpinControls, type SimSpeed } from './SpinControls';
import type { SpinRecord } from '../../engine/rouletteEngine';
import styles from './SimulationPanel.module.css';

interface SimulationPanelProps {
  lastRecord: SpinRecord | null;
  isRunning: boolean;
  isMultiRunning: boolean;
  hasStrategy: boolean;
  onSingleSpin: () => void;
  onSimulate: () => void;
  onStop: () => void;
  onMultiRun: () => void;
  speed: SimSpeed;
  onSpeedChange: (speed: SimSpeed) => void;
  maxSpins: number;
  onMaxSpinsChange: (n: number) => void;
  numRuns: number;
  onNumRunsChange: (n: number) => void;
}

export function SimulationPanel({
  lastRecord,
  isRunning,
  isMultiRunning,
  hasStrategy,
  onSingleSpin,
  onSimulate,
  onStop,
  onMultiRun,
  speed,
  onSpeedChange,
  maxSpins,
  onMaxSpinsChange,
  numRuns,
  onNumRunsChange,
}: SimulationPanelProps) {
  return (
    <div className={styles.container}>
      <div className={styles.wheelSection}>
        <RouletteWheel
          lastNumber={lastRecord?.result.number ?? null}
          spinning={isRunning}
        />
        <BetDisplay
          bets={lastRecord?.bets ?? []}
          profit={lastRecord?.profit ?? null}
        />
      </div>
      <div className={styles.controlsSection}>
        <SpinControls
          onSingleSpin={onSingleSpin}
          onSimulate={onSimulate}
          onStop={onStop}
          onMultiRun={onMultiRun}
          isRunning={isRunning}
          isMultiRunning={isMultiRunning}
          hasStrategy={hasStrategy}
          speed={speed}
          onSpeedChange={onSpeedChange}
          maxSpins={maxSpins}
          onMaxSpinsChange={onMaxSpinsChange}
          numRuns={numRuns}
          onNumRunsChange={onNumRunsChange}
        />
      </div>
    </div>
  );
}
