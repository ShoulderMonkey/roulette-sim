// src/components/SimulationPanel/SimulationPanel.tsx
import { RouletteWheel } from './RouletteWheel';
import { BetDisplay } from './BetDisplay';
import { SpinControls, type SimSpeed } from './SpinControls';
import type { SpinRecord } from '../../engine/rouletteEngine';
import styles from './SimulationPanel.module.css';

interface SimulationPanelProps {
  lastRecord: SpinRecord | null;
  isRunning: boolean;
  hasStrategy: boolean;
  onSingleSpin: () => void;
  onSimulate: () => void;
  onStop: () => void;
  speed: SimSpeed;
  onSpeedChange: (speed: SimSpeed) => void;
  maxSpins: number;
  onMaxSpinsChange: (n: number) => void;
}

export function SimulationPanel({
  lastRecord,
  isRunning,
  hasStrategy,
  onSingleSpin,
  onSimulate,
  onStop,
  speed,
  onSpeedChange,
  maxSpins,
  onMaxSpinsChange,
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
          isRunning={isRunning}
          hasStrategy={hasStrategy}
          speed={speed}
          onSpeedChange={onSpeedChange}
          maxSpins={maxSpins}
          onMaxSpinsChange={onMaxSpinsChange}
        />
      </div>
    </div>
  );
}
