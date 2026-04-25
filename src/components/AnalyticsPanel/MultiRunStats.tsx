// src/components/AnalyticsPanel/MultiRunStats.tsx
// MODIFIED 2026-04-25: created — aggregate stats for multi-run (Monte Carlo) results
import type { MultiRunResult } from '../../engine/rouletteEngine';
import styles from './MultiRunStats.module.css';

interface MultiRunStatsProps {
  result: MultiRunResult;
  initialBankroll: number;
}

export function MultiRunStats({ result, initialBankroll }: MultiRunStatsProps) {
  const {
    runs,
    ruinRate,
    targetRate,
    medianFinalBankroll,
    meanFinalBankroll,
    p10FinalBankroll,
    p90FinalBankroll,
    medianNetProfit,
    medianMaxDrawdown,
    medianWinRate,
  } = result;

  const fmt = (n: number) => Math.round(n).toLocaleString('it-IT');
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
  const sign = (n: number) => (n >= 0 ? `+${fmt(n)}` : fmt(n));

  return (
    <div className={styles.container}>
      <div className={styles.row}>
        <div className={styles.stat}>
          <span className={styles.label}>Run totali</span>
          <span className={styles.value}>{runs.length}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Tasso rovina</span>
          <span className={`${styles.value} ${ruinRate > 0 ? styles.negative : styles.neutral}`}>
            {pct(ruinRate)}
          </span>
        </div>
        {targetRate > 0 && (
          <div className={styles.stat}>
            <span className={styles.label}>Tasso target</span>
            <span className={`${styles.value} ${styles.positive}`}>{pct(targetRate)}</span>
          </div>
        )}
        <div className={styles.stat}>
          <span className={styles.label}>Win rate mediano</span>
          <span className={styles.value}>{pct(medianWinRate)}</span>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.stat}>
          <span className={styles.label}>Bankroll mediano</span>
          <span className={styles.value}>{fmt(medianFinalBankroll)}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Bankroll medio</span>
          <span className={styles.value}>{fmt(meanFinalBankroll)}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>P&L mediano</span>
          <span
            className={`${styles.value} ${medianNetProfit >= 0 ? styles.positive : styles.negative}`}
          >
            {sign(medianNetProfit)}
          </span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Drawdown mediano</span>
          <span className={`${styles.value} ${styles.negative}`}>
            -{fmt(medianMaxDrawdown)}
          </span>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.stat}>
          <span className={styles.label}>P10 bankroll</span>
          <span
            className={`${styles.value} ${
              p10FinalBankroll < initialBankroll ? styles.negative : styles.positive
            }`}
          >
            {fmt(p10FinalBankroll)}
          </span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>P90 bankroll</span>
          <span
            className={`${styles.value} ${
              p90FinalBankroll >= initialBankroll ? styles.positive : styles.negative
            }`}
          >
            {fmt(p90FinalBankroll)}
          </span>
        </div>
      </div>
    </div>
  );
}
