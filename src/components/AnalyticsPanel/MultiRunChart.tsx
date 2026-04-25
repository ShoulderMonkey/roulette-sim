// src/components/AnalyticsPanel/MultiRunChart.tsx
// MODIFIED 2026-04-25: created — overlay P&L curves for multi-run (Monte Carlo) visualization
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceLine, ResponsiveContainer } from 'recharts';
import type { MultiRunResult } from '../../engine/rouletteEngine';
import styles from './MultiRunChart.module.css';

// DECISION: cap displayed curves at 50 — beyond this recharts performance degrades and curves
// become unreadable. For N > 50 we sample evenly across all runs.
const MAX_DISPLAY = 50;

function sampleEvenly<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  const step = arr.length / n;
  return Array.from({ length: n }, (_, i) => arr[Math.floor(i * step)]);
}

interface MultiRunChartProps {
  result: MultiRunResult;
  initialBankroll: number;
}

export function MultiRunChart({ result, initialBankroll }: MultiRunChartProps) {
  const { runs } = result;
  const sampled = sampleEvenly(runs, MAX_DISPLAY);

  const maxLen = Math.max(...sampled.map((r) => r.records.length));

  if (maxLen === 0) {
    return <div className={styles.empty}>Nessun dato disponibile</div>;
  }

  // Build unified data: each entry has spin index + one key per sampled run + median
  const chartData: Array<Record<string, number | null>> = Array.from({ length: maxLen }, (_, i) => {
    const entry: Record<string, number | null> = { spin: i + 1 };

    // Individual run trajectories
    sampled.forEach((run, j) => {
      entry[`r${j}`] = run.records[i]?.bankrollAfter ?? null;
    });

    // Median across runs still alive at this spin
    const alive = sampled
      .map((r) => r.records[i]?.bankrollAfter)
      .filter((v): v is number => v !== undefined);
    if (alive.length > 0) {
      const sorted = [...alive].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      entry['median'] =
        sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    } else {
      entry['median'] = null;
    }

    return entry;
  });

  return (
    <div className={styles.container}>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis dataKey="spin" tick={{ fill: '#aaa', fontSize: 11 }} />
          <YAxis tick={{ fill: '#aaa', fontSize: 11 }} />
          <ReferenceLine y={initialBankroll} stroke="#555" strokeDasharray="4 4" />

          {/* Individual run curves — semitransparent, color-coded by stop reason */}
          {sampled.map((run, j) => (
            <Line
              key={j}
              type="monotone"
              dataKey={`r${j}`}
              stroke={run.stopReason === 'ruin' ? '#ef4444' : '#4ade80'}
              strokeOpacity={0.15}
              dot={false}
              strokeWidth={1}
              isAnimationActive={false}
              connectNulls={false}
              legendType="none"
            />
          ))}

          {/* Bold median line */}
          <Line
            type="monotone"
            dataKey="median"
            stroke="#facc15"
            strokeOpacity={0.9}
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
            connectNulls={false}
            legendType="none"
          />
        </LineChart>
      </ResponsiveContainer>

      <div className={styles.legend}>
        <span className={styles.legendGreen}>— Sopravvissute</span>
        <span className={styles.legendRed}>— Rovinate</span>
        <span className={styles.legendYellow}>— Mediana</span>
        {runs.length > MAX_DISPLAY && (
          <span className={styles.legendNote}>
            ({MAX_DISPLAY} di {runs.length} run visualizzate)
          </span>
        )}
      </div>
    </div>
  );
}
