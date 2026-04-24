// src/components/AnalyticsPanel/StatsCard.tsx
import type { SimulationResult } from '../../engine/rouletteEngine';
import styles from './StatsCard.module.css';

interface StatsCardProps {
  result: SimulationResult | null;
  initialBankroll: number;
}

export function StatsCard({ result, initialBankroll }: StatsCardProps) {
  if (!result) {
    return (
      <div className={styles.grid}>
        {['Win Rate', 'Net Profit', 'Max Drawdown', 'Spin totali'].map((label) => (
          <div key={label} className={styles.card}>
            <span className={styles.label}>{label}</span>
            <span className={styles.value}>—</span>
          </div>
        ))}
      </div>
    );
  }

  const netProfitClass = result.netProfit >= 0 ? styles.positive : styles.negative;
  const stopReasonLabels: Record<string, string> = {
    max_spins: 'Spin massimi raggiunti',
    ruin: 'Rovina',
    target_reached: 'Target raggiunto',
  };

  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <span className={styles.label}>Win Rate</span>
        <span className={styles.value}>{(result.winRate * 100).toFixed(1)}%</span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Net Profit</span>
        <span className={`${styles.value} ${netProfitClass}`}>
          {result.netProfit >= 0 ? '+' : ''}{result.netProfit.toFixed(2)}
        </span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Max Drawdown</span>
        <span className={`${styles.value} ${styles.negative}`}>
          -{result.maxDrawdown.toFixed(2)}
        </span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Spin totali</span>
        <span className={styles.value}>{result.totalSpins}</span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Bankroll finale</span>
        <span className={`${styles.value} ${result.finalBankroll >= initialBankroll ? styles.positive : styles.negative}`}>
          {result.finalBankroll.toFixed(2)}
        </span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Stop</span>
        <span className={styles.value}>{stopReasonLabels[result.stopReason]}</span>
      </div>
    </div>
  );
}
