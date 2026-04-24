// src/components/AnalyticsPanel/AnalyticsPanel.tsx
// MODIFIED 2026-04-24: added liveRecords prop for real-time P&L chart during animated simulation
import type { SimulationResult, SpinRecord } from '../../engine/rouletteEngine';
import { PLChart } from './PLChart';
import { StatsCard } from './StatsCard';
import { BankrollGauge } from './BankrollGauge';
import styles from './AnalyticsPanel.module.css';

interface AnalyticsPanelProps {
  result: SimulationResult | null;
  initialBankroll: number;
  targetBankroll: number;
  currentBankroll: number;
  liveRecords: SpinRecord[];
}

export function AnalyticsPanel({ result, initialBankroll, targetBankroll, currentBankroll, liveRecords }: AnalyticsPanelProps) {
  // Use finalResult.records when available, otherwise fall back to liveRecords (real-time during animation)
  const chartRecords = result?.records ?? liveRecords;

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Analytics</h3>
      <BankrollGauge
        current={currentBankroll}
        initial={initialBankroll}
        target={targetBankroll}
      />
      <div className={styles.chartSection}>
        <span className={styles.sectionLabel}>P&L per spin</span>
        <PLChart records={chartRecords} initialBankroll={initialBankroll} />
      </div>
      <div className={styles.statsSection}>
        <StatsCard result={result} initialBankroll={initialBankroll} />
      </div>
    </div>
  );
}
