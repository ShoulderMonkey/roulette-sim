// src/components/AnalyticsPanel/PLChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import type { SpinRecord } from '../../engine/rouletteEngine';
import styles from './PLChart.module.css';

interface PLChartProps {
  records: SpinRecord[];
  initialBankroll: number;
}

export function PLChart({ records, initialBankroll }: PLChartProps) {
  const data = records.map((r) => ({
    spin: r.spinIndex + 1,
    bankroll: Math.round(r.bankrollAfter * 100) / 100,
    profit: Math.round((r.bankrollAfter - initialBankroll) * 100) / 100,
  }));

  if (data.length === 0) {
    return (
      <div className={styles.empty}>
        Avvia la simulazione per vedere il grafico P&L
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis
            dataKey="spin"
            tick={{ fill: '#aaa', fontSize: 11 }}
            label={{ value: 'Spin', position: 'insideBottom', fill: '#aaa', fontSize: 11 }}
          />
          <YAxis
            tick={{ fill: '#aaa', fontSize: 11 }}
            tickFormatter={(v: number) => `${v}`}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #444', borderRadius: 6 }}
            labelStyle={{ color: '#ccc' }}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter={(value: any, name: any) => [
              `${value}`,
              name === 'bankroll' ? 'Bankroll' : 'P&L',
            ]}
          />
          <ReferenceLine y={initialBankroll} stroke="#555" strokeDasharray="4 4" />
          <Line
            type="monotone"
            dataKey="bankroll"
            stroke="#4ade80"
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
