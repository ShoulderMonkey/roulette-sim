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
+ `npm run build`, tutti e tre verdi. Anche `npm run lint` è verde oggi (0 errori, 0 warning):
tienilo tale, correggendo i problemi invece di disabilitare le regole.

## Contratto pubblico (NON modificare senza approvazione utente)
Il file `src/types/strategy.ts` definisce le interfacce `Strategy`, `Bet`, `BetType`,
`SpinResult`, `StrategyContext`. Qualsiasi modifica è un breaking change per le strategie
già salvate dall'utente in localStorage.

## Convenzioni codebase
- CSS: CSS Modules (`.module.css`) — usato uniformemente in tutta la codebase
- Nessun `any` implicito (solo con eslint-disable e giustificazione)
- Commenti `// DECISION:` per scelte architetturali opinabili
- Commenti `// MODIFIED [data]:` su file modificati in sessione
- Ogni modifica a `src/engine/` va coperta da test in `src/engine/*.test.ts`
- Niente `useEffect` per sincronizzare stato con altro stato: deriva il valore (vedi
  `config` in `App.tsx` e `activeTab` in `AnalyticsPanel.tsx`). La regola
  `react-hooks/set-state-in-effect` lo intercetta.

## Dipendenze principali
- `recharts` — grafici P&L
- `@monaco-editor/react` — editor TypeScript integrato (VS Code engine)
- `lucide-react` — icone UI
- `vitest` (dev) — suite di test del motore; riusa la config Vite esistente

## Struttura directory
```
docs/AGENT_PROMPT.md                   ← copia pubblicata del prompt di generazione
LICENSE                                ← MIT, Lorenzo Bartolini 2026
src/
├── types/strategy.ts                  ← contratto pubblico (NON toccare senza approvazione)
├── engine/rouletteEngine.ts           ← spinWheel, resolveBets, runSimulation, computeMultiRunResult
├── engine/rouletteEngine.test.ts      ← test del motore (payout, stop, drawdown, multi-run)
├── engine/strategyRunner.ts           ← compileStrategy, esecuzione in scope isolato
├── engine/strategyRunner.test.ts      ← test del contratto Strategy e degli errori runtime
├── store/strategyStore.ts             ← localStorage CRUD centralizzato
├── examples/martingale.ts             ← strategia esempio (oggetto)
├── examples/martingaleCode.ts         ← strategia esempio (stringa per editor)
├── examples/presets.ts                ← 8 preset di strategie popolari
├── components/
│   ├── App.tsx / App.module.css       ← root: orchestrazione stato simulazione
│   ├── Sidebar/                       ← libreria strategie + preset + config simulazione
│   ├── EditorPanel/                   ← Monaco editor + controlli + tab documentazione
│   ├── SimulationPanel/               ← ruota SVG + puntate + spin controls + multi-run
│   └── AnalyticsPanel/                ← gauge bankroll + P&L + stats + tab multi-run
├── assets/                            ← residui del template Vite, non referenziati
├── index.css                          ← reset globale + scrollbar dark
└── main.tsx                           ← entry point (monta components/App)
```

## Note architetturali chiave
- `strategyRunner.ts`: transpiler TypeScript regex-based (no dipendenze extra). Copre
  i casi d'uso tipici delle strategie. Per TypeScript avanzato (generics complessi, decoratori)
  potrebbero esserci errori di runtime invece di errori di sintassi.
- `strategyRunner.ts`: `new Function` con i globali oscurati è **isolamento da accessi
  accidentali, non un confine di sicurezza**. Non descriverlo come una sandbox sicura: il
  codice eseguito è dell'utente stesso, in locale, senza backend. Vale per il codice, i
  commenti e il README.
- `App.tsx`: stato simulazione gestito con `useRef` (loop) + `useState` (UI). `liveRecords`
  state aggiorna il grafico P&L spin-by-spin in modalità animata.
- `App.tsx`: `config` è derivato (`useMemo` su `baseConfig` + `maxSpins`), non sincronizzato
  con un effect. `maxSpins` si modifica sia da `SpinControls` sia dal pannello di configurazione.
- `AnalyticsPanel.tsx`: `activeTab` è derivato da `multiRunResult` + ultima scelta esplicita
  dell'utente; un nuovo risultato multi-run riporta il tab su 'multi'.
- `localStorage` va usato SOLO tramite `strategyStore.ts`.
- Il chunk size warning di Monaco in `vite build` è atteso e non è un errore.
