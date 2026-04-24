// src/components/AnalyticsPanel/BankrollGauge.tsx
import styles from './BankrollGauge.module.css';

interface BankrollGaugeProps {
  current: number;
  initial: number;
  target: number;
}

export function BankrollGauge({ current, initial, target }: BankrollGaugeProps) {
  const maxValue = target > 0 ? Math.max(initial, target, current) : Math.max(initial * 2, current);
  const percentage = Math.min(100, Math.max(0, (current / maxValue) * 100));
  const initialPercentage = Math.min(100, (initial / maxValue) * 100);

  const barColor = current >= initial ? '#4ade80' : '#f87171';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.label}>Bankroll</span>
        <span className={styles.values}>
          <span style={{ color: barColor }}>{current.toFixed(0)}</span>
          <span className={styles.separator}>/</span>
          <span className={styles.initial}>{initial}</span>
          {target > 0 && (
            <>
              <span className={styles.separator}>→</span>
              <span className={styles.target}>{target}</span>
            </>
          )}
        </span>
      </div>
      <div className={styles.track}>
        <div
          className={styles.fill}
          style={{ width: `${percentage}%`, backgroundColor: barColor }}
        />
        <div
          className={styles.marker}
          style={{ left: `${initialPercentage}%` }}
          title={`Bankroll iniziale: ${initial}`}
        />
        {target > 0 && (
          <div
            className={styles.targetMarker}
            style={{ left: `${Math.min(100, (target / maxValue) * 100)}%` }}
            title={`Target: ${target}`}
          />
        )}
      </div>
    </div>
  );
}
