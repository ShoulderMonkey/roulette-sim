// src/components/SimulationPanel/RouletteWheel.tsx
import styles from './RouletteWheel.module.css';

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

// Ordine dei numeri nella roulette europea
const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

interface RouletteWheelProps {
  lastNumber: number | null;
  spinning: boolean;
}

function getColor(n: number): string {
  if (n === 0) return '#16a34a';
  return RED_NUMBERS.has(n) ? '#dc2626' : '#1a1a1a';
}

export function RouletteWheel({ lastNumber, spinning }: RouletteWheelProps) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 95;
  const innerR = 60;
  const numSlices = WHEEL_ORDER.length;
  const anglePerSlice = (2 * Math.PI) / numSlices;

  const slices = WHEEL_ORDER.map((num, i) => {
    const startAngle = i * anglePerSlice - Math.PI / 2;
    const endAngle = startAngle + anglePerSlice;

    const x1 = cx + outerR * Math.cos(startAngle);
    const y1 = cy + outerR * Math.sin(startAngle);
    const x2 = cx + outerR * Math.cos(endAngle);
    const y2 = cy + outerR * Math.sin(endAngle);
    const x3 = cx + innerR * Math.cos(endAngle);
    const y3 = cy + innerR * Math.sin(endAngle);
    const x4 = cx + innerR * Math.cos(startAngle);
    const y4 = cy + innerR * Math.sin(startAngle);

    const midAngle = startAngle + anglePerSlice / 2;
    const textR = (outerR + innerR) / 2;
    const tx = cx + textR * Math.cos(midAngle);
    const ty = cy + textR * Math.sin(midAngle);

    const isActive = lastNumber !== null && num === lastNumber;
    const fillColor = isActive ? '#facc15' : getColor(num);

    return { num, x1, y1, x2, y2, x3, y3, x4, y4, tx, ty, midAngle, isActive, fillColor };
  });

  return (
    <div className={styles.container}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={spinning ? styles.spinning : ''}
      >
        {slices.map(({ num, x1, y1, x2, y2, x3, y3, x4, y4, tx, ty, midAngle, isActive, fillColor }) => (
          <g key={num}>
            <path
              d={`M ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`}
              fill={fillColor}
              stroke="#111"
              strokeWidth="0.5"
            />
            <text
              x={tx}
              y={ty}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="5"
              fill={isActive ? '#111' : '#eee'}
              fontWeight={isActive ? 'bold' : 'normal'}
              transform={`rotate(${(midAngle * 180) / Math.PI + 90}, ${tx}, ${ty})`}
            >
              {num}
            </text>
          </g>
        ))}
        {/* Centro della ruota */}
        <circle cx={cx} cy={cy} r={innerR} fill="#1a1a2e" stroke="#333" strokeWidth="1" />
        {lastNumber !== null && (
          <>
            <text
              x={cx}
              y={cy - 8}
              textAnchor="middle"
              fontSize="20"
              fontWeight="bold"
              fill={lastNumber === 0 ? '#4ade80' : RED_NUMBERS.has(lastNumber) ? '#f87171' : '#e0e0e0'}
            >
              {lastNumber}
            </text>
            <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#888">
              {lastNumber === 0 ? 'verde' : RED_NUMBERS.has(lastNumber) ? 'rosso' : 'nero'}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
