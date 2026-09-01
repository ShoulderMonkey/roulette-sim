# Roulette Simulator — Contesto per Claude Code

## Stack
React + Vite + TypeScript. Tutto client-side, nessun backend.

## Comandi essenziali
- `npm run dev` — avvia dev server su localhost:5173
- `npm test` — suite di test del motore (`vitest run`)
- `npm run type-check` — verifica TypeScript senza build (`tsc -p tsconfig.app.json --noEmit`)
- `npm run lint` — ESLint su tutta la codebase (`eslint .`)
- `npm run build` — build di produzione (`tsc -b && vite build`)

Il quality gate prima di dichiarare una sessione completata è: `npm test` + `npm run type-check`
+ `npm run build`, tutti e tre verdi.

## Contratto pubblico (NON modificare senza approvazione utente)
Il file `src/types/strategy.ts` definisce le interfacce `Strategy`, `Bet`, `BetType`,
`SpinResult`, `StrategyContext`. Qualsiasi modifica è un breaking change per le strategie
già salvate dall'utente in localStorage.

## Convenzioni codebase
- CSS: CSS Modules (`.module.css`) — usato uniformemente in tutta la codebase
- Nessun `any` implicito (solo con eslint-disable e giustificazione)
- Commenti `// DECISION:` per scelte architetturali opinabili
- Commenti `// MODIFIED [data]:` su file modificati in sessione

## Dipendenze principali
- `recharts` — grafici P&L
- `@monaco-editor/react` — editor TypeScript integrato (VS Code engine)
- `lucide-react` — icone UI

## Struttura directory
```
src/
├── types/strategy.ts                  ← contratto pubblico (NON toccare senza approvazione)
├── engine/rouletteEngine.ts           ← spinWheel, resolveBets, runSimulation
├── engine/strategyRunner.ts           ← compileStrategy, sandbox new Function()
├── store/strategyStore.ts             ← localStorage CRUD centralizzato
├── examples/martingale.ts             ← strategia esempio (oggetto)
├── examples/martingaleCode.ts         ← strategia esempio (stringa per editor)
├── components/
│   ├── App.tsx / App.module.css       ← root: orchestrazione stato simulazione
│   ├── Sidebar/                       ← libreria strategie + config simulazione
│   ├── EditorPanel/                   ← Monaco editor + controlli
│   ├── SimulationPanel/               ← ruota SVG + puntate + spin controls
│   └── AnalyticsPanel/                ← gauge bankroll + grafico P&L + stats
├── index.css                          ← reset globale + scrollbar dark
└── main.tsx                           ← entry point
```

## Note architetturali chiave
- `strategyRunner.ts`: transpiler TypeScript regex-based (no dipendenze extra). Copre
  i casi d'uso tipici delle strategie. Per TypeScript avanzato (generics complessi, decoratori)
  potrebbero esserci errori di runtime invece di errori di sintassi.
- `App.tsx`: stato simulazione gestito con `useRef` (loop) + `useState` (UI). `liveRecords`
  state aggiorna il grafico P&L spin-by-spin in modalità animata.
- `localStorage` va usato SOLO tramite `strategyStore.ts`.
- Il chunk size warning di Monaco in `vite build` è atteso e non è un errore.
