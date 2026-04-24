// src/components/SimulationPanel/BetDisplay.tsx
import type { Bet } from '../../types/strategy';
import styles from './BetDisplay.module.css';

interface BetDisplayProps {
  bets: Bet[];
  profit: number | null;
}

function betLabel(bet: Bet): string {
  const { type } = bet;
  switch (type.kind) {
    case 'straight': return `Numero ${type.number}`;
    case 'red': return 'Rosso';
    case 'black': return 'Nero';
    case 'odd': return 'Dispari';
    case 'even': return 'Pari';
    case 'low': return '1-18 (Basso)';
    case 'high': return '19-36 (Alto)';
    case 'dozen': return `Dozzina ${type.group}`;
    case 'column': return `Colonna ${type.group}`;
  }
}

export function BetDisplay({ bets, profit }: BetDisplayProps) {
  if (bets.length === 0) {
    return (
      <div className={styles.empty}>
        Nessuna puntata per questo giro
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.bets}>
        {bets.map((bet, i) => (
          <div key={i} className={styles.bet}>
            <span className={styles.betLabel}>{betLabel(bet)}</span>
            <span className={styles.betAmount}>{bet.amount}</span>
          </div>
        ))}
      </div>
      {profit !== null && (
        <div className={`${styles.profit} ${profit >= 0 ? styles.win : styles.loss}`}>
          {profit >= 0 ? '+' : ''}{profit.toFixed(2)}
        </div>
      )}
    </div>
  );
}
