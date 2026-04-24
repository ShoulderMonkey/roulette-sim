// src/components/Sidebar/SimulationConfigPanel.tsx
import type { SimulationConfig } from '../../engine/rouletteEngine';
import styles from './SimulationConfigPanel.module.css';

interface SimulationConfigPanelProps {
  config: SimulationConfig;
  onConfigChange: (config: SimulationConfig) => void;
}

export function SimulationConfigPanel({ config, onConfigChange }: SimulationConfigPanelProps) {
  function update(key: keyof SimulationConfig, value: number) {
    onConfigChange({ ...config, [key]: value });
  }

  return (
    <div className={styles.container}>
      <div className={styles.field}>
        <label className={styles.label}>Bankroll iniziale</label>
        <input
          type="number"
          className={styles.input}
          value={config.initialBankroll}
          min={1}
          onChange={(e) => update('initialBankroll', Math.max(1, parseInt(e.target.value) || 1))}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Max spin</label>
        <input
          type="number"
          className={styles.input}
          value={config.maxSpins}
          min={1}
          max={10000}
          onChange={(e) => update('maxSpins', Math.max(1, Math.min(10000, parseInt(e.target.value) || 1)))}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Target bankroll <span className={styles.hint}>(0 = off)</span></label>
        <input
          type="number"
          className={styles.input}
          value={config.targetBankroll}
          min={0}
          onChange={(e) => update('targetBankroll', Math.max(0, parseInt(e.target.value) || 0))}
        />
      </div>
    </div>
  );
}
