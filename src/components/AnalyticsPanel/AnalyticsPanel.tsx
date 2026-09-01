// src/components/AnalyticsPanel/AnalyticsPanel.tsx
// MODIFIED 2026-04-24: added liveRecords prop for real-time P&L chart during animated simulation
// MODIFIED 2026-04-25: added multi-run tab with MultiRunChart and MultiRunStats
// MODIFIED 2026-09-01: tab attivo derivato (era un useEffect che forzava setActiveTab)
import { useState } from 'react';
import type { SimulationResult, SpinRecord, MultiRunResult } from '../../engine/rouletteEngine';
import { PLChart } from './PLChart';
import { StatsCard } from './StatsCard';
import { BankrollGauge } from './BankrollGauge';
import { MultiRunChart } from './MultiRunChart';
import { MultiRunStats } from './MultiRunStats';
import styles from './AnalyticsPanel.module.css';

type Tab = 'single' | 'multi';

interface AnalyticsPanelProps {
  result: SimulationResult | null;
  initialBankroll: number;
  targetBankroll: number;
  currentBankroll: number;
  liveRecords: SpinRecord[];
  multiRunResult: MultiRunResult | null;
}

export function AnalyticsPanel({
  result,
  initialBankroll,
  targetBankroll,
  currentBankroll,
  liveRecords,
  multiRunResult,
}: AnalyticsPanelProps) {
  // DECISION: il tab attivo è derivato invece di essere forzato da un useEffect.
  // La scelta manuale vale finché il multiRunResult resta lo stesso: quando ne arriva uno
  // nuovo la derivazione torna su 'multi', esattamente come faceva l'effect precedente.
  const [tabChoice, setTabChoice] = useState<{ tab: Tab; forResult: MultiRunResult | null }>({
    tab: 'single',
    forResult: null,
  });

  const activeTab: Tab =
    tabChoice.forResult === multiRunResult
      ? tabChoice.tab
      : multiRunResult
        ? 'multi'
        : 'single';

  const chartRecords = result?.records ?? liveRecords;

  return (
    <div className={styles.container}>
      <div className={styles.tabBar}>
        <button
          className={`${styles.tab} ${activeTab === 'single' ? styles.tabActive : ''}`}
          onClick={() => setTabChoice({ tab: 'single', forResult: multiRunResult })}
        >
          Singola
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'multi' ? styles.tabActive : ''} ${!multiRunResult ? styles.tabDisabled : ''}`}
          onClick={() => multiRunResult && setTabChoice({ tab: 'multi', forResult: multiRunResult })}
          disabled={!multiRunResult}
          title={!multiRunResult ? 'Esegui prima una simulazione multi-run' : undefined}
        >
          Multi-run
          {multiRunResult && (
            <span className={styles.tabBadge}>{multiRunResult.runs.length}</span>
          )}
        </button>
      </div>

      {activeTab === 'single' && (
        <>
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
        </>
      )}

      {activeTab === 'multi' && multiRunResult && (
        <>
          <div className={styles.chartSection}>
            <span className={styles.sectionLabel}>
              Traiettorie P&L — {multiRunResult.runs.length} run
            </span>
            <MultiRunChart result={multiRunResult} initialBankroll={initialBankroll} />
          </div>
          <div className={styles.statsSection}>
            <MultiRunStats result={multiRunResult} initialBankroll={initialBankroll} />
          </div>
        </>
      )}
    </div>
  );
}
