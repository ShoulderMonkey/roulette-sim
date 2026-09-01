# AGENT_REPORT.md — Roulette Simulator

## Comando per avviare il dev server

```bash
cd roulette-sim
npm run dev
```

---

## File creati

| File | Descrizione |
|------|-------------|
| `src/types/strategy.ts` | Contratto pubblico delle strategie: `BetType`, `Bet`, `SpinResult`, `StrategyContext`, `Strategy` |
| `src/engine/rouletteEngine.ts` | Motore di simulazione: `spinWheel`, `resolveBets`, `runSimulation`, `InvalidBetError` |
| `src/engine/strategyRunner.ts` | Sandbox per il codice utente: `compileStrategy`, transpiler TypeScript minimale, `CompileError` |
| `src/store/strategyStore.ts` | Persistenza localStorage centralizzata: `loadStrategies`, `saveStrategy`, `deleteStrategy`, `updateStrategy` |
| `src/examples/martingale.ts` | Implementazione completa della strategia Martingala (con commenti didattici) |
| `src/examples/martingaleCode.ts` | Codice Martingala come stringa da mostrare nell'editor al primo avvio |
| `src/components/App.tsx` | Componente root: orchestrazione stato simulazione, compilation pipeline |
| `src/components/App.module.css` | Layout a due colonne (sidebar + main) |
| `src/components/Sidebar/Sidebar.tsx` | Sidebar con libreria strategie e pannello configurazione |
| `src/components/Sidebar/Sidebar.module.css` | Stili sidebar |
| `src/components/Sidebar/StrategyLibrary.tsx` | Lista strategie con CRUD (carica, rinomina inline, duplica, elimina con confirm) |
| `src/components/Sidebar/StrategyLibrary.module.css` | Stili libreria strategie |
| `src/components/Sidebar/SimulationConfigPanel.tsx` | Pannello configurazione: bankroll, max spin, target |
| `src/components/Sidebar/SimulationConfigPanel.module.css` | Stili configurazione |
| `src/components/EditorPanel/EditorPanel.tsx` | Monaco Editor con type definitions iniettate per autocompletamento `Strategy` |
| `src/components/EditorPanel/EditorPanel.module.css` | Stili editor |
| `src/components/EditorPanel/EditorControls.tsx` | Bottoni Esegui / Salva / Reset |
| `src/components/EditorPanel/EditorControls.module.css` | Stili controlli editor |
| `src/components/SimulationPanel/SimulationPanel.tsx` | Pannello simulazione: ruota + puntate + controlli |
| `src/components/SimulationPanel/SimulationPanel.module.css` | Stili pannello simulazione |
| `src/components/SimulationPanel/RouletteWheel.tsx` | SVG ruota europea (37 slot, animazione spin) con evidenziazione numero uscito |
| `src/components/SimulationPanel/RouletteWheel.module.css` | Stili ruota + animazione CSS |
| `src/components/SimulationPanel/BetDisplay.tsx` | Visualizza puntate del giro corrente e risultato (±profit) |
| `src/components/SimulationPanel/BetDisplay.module.css` | Stili bet display |
| `src/components/SimulationPanel/SpinControls.tsx` | Controlli: Spin singolo, Simula N spin, Stop, velocità, max spin |
| `src/components/SimulationPanel/SpinControls.module.css` | Stili controlli spin |
| `src/components/AnalyticsPanel/AnalyticsPanel.tsx` | Pannello analytics: gauge bankroll + grafico P&L + statistiche |
| `src/components/AnalyticsPanel/AnalyticsPanel.module.css` | Stili analytics panel |
| `src/components/AnalyticsPanel/PLChart.tsx` | Grafico P&L spin-by-spin con Recharts LineChart |
| `src/components/AnalyticsPanel/PLChart.module.css` | Stili grafico |
| `src/components/AnalyticsPanel/StatsCard.tsx` | Card statistiche: win rate, net profit, max drawdown, spin totali, stop reason |
| `src/components/AnalyticsPanel/StatsCard.module.css` | Stili stats card |
| `src/components/AnalyticsPanel/BankrollGauge.tsx` | Barra progresso bankroll attuale vs iniziale vs target |
| `src/components/AnalyticsPanel/BankrollGauge.module.css` | Stili gauge |
| `src/index.css` | Reset CSS globale e scrollbar dark |
| `src/engine/rouletteEngine.test.ts` | Test del motore: payout di ogni `BetType`, classificazione dei 37 numeri, condizioni di stop, drawdown, statistiche multi-run |
| `src/engine/strategyRunner.test.ts` | Test della sandbox: violazioni del contratto `Strategy`, compilazione ed esecuzione, isolamento delle eccezioni di `getBets` |

---

## Dipendenze installate

| Dipendenza | Motivazione |
|------------|-------------|
| `recharts` | Grafico P&L spin-by-spin con aggiornamento in tempo reale |
| `@monaco-editor/react` | Editor TypeScript con intellisense (VS Code engine) |
| `lucide-react` | Icone UI leggere e consistenti |

### Dipendenze di sviluppo aggiunte fuori dal Passo 1

`// ADDED_DEP: vitest — motivazione:` il prompt non prevedeva una suite di test, ma il motore di
simulazione (payout, condizioni di stop, drawdown, statistiche multi-run) è la parte del progetto
in cui un errore è silenzioso: produce numeri plausibili ma sbagliati, che nessun controllo di
tipo o di build può intercettare. `vitest` è la scelta obbligata a parità di stack — riusa la
configurazione Vite già presente e non introduce né un secondo bundler né un transform separato.
Resta una devDependency: non entra nel bundle di produzione.

---

## Decisioni architetturali

### Transpiler TypeScript minimale (strategyRunner.ts)
**Scelta**: regex-based stripping invece di un compilatore completo (es. `typescript` npm package o Babel).
**Motivazione**: mantiene zero dipendenze extra. La stragrande maggioranza del codice utente per strategie di roulette usa solo type annotations di base compatibili con questa trasformazione.
**Alternativa scartata**: `monaco.languages.typescript.getTypeScriptWorker()` — richiederebbe di passare l'istanza Monaco attraverso tutto lo stack, complicando l'architettura.

### Stato simulazione tramite `useRef` + `useState` ibrido
**Scelta**: `simulationStateRef` come ref mutabile per il loop di simulazione, con `setLastRecord`/`setCurrentBankroll`/`setFinalResult` per aggiornare la UI.
**Motivazione**: evita il re-rendering ad ogni spin in modalità istantanea (centinaia di aggiornamenti sincroni) mantenendo reattività nella modalità animata.

### CSS Modules (`.module.css`)
**Scelta**: CSS Modules uniformi in tutti i componenti.
**Alternativa scartata**: Tailwind — richiederebbe configurazione aggiuntiva e l'installazione non era nel prompt originale.

### `new Function()` per sandbox
**Scelta**: `new Function(code)` con argomenti espliciti e variabili pericolose shadowed a `undefined`.
**Motivazione**: il prompt lo richiede esplicitamente. Non usa `eval()` diretto.

### Grafico P&L
**Scelta**: il grafico mostra il bankroll spin-by-spin usando i `records` del `SimulationResult`.
**Nota**: in modalità animata il grafico si aggiorna solo a fine simulazione (tramite `setFinalResult`), mentre il `BankrollGauge` si aggiorna ad ogni tick (tramite `setCurrentBankroll`). In modalità istantanea tutto si aggiorna in un unico batch.

---

## TODO rimasti aperti

1. **Grafico P&L real-time in modalità animata**: il grafico Recharts si aggiorna a fine simulazione, non ad ogni spin. Il `BankrollGauge` è real-time. Per un grafico completamente real-time servirebbero `useState` per i records accumulati aggiornato ad ogni tick (accettabile con piccolo impatto performance).

2. **SessionHistory**: il pannello "Sessioni passate" menzionato nella struttura UI non è stato implementato. Richiederebbe persistenza di risultati di simulazione passate in localStorage.

3. **Transpiler TypeScript**: il transpiler regex-based non copre tutti i casi di TypeScript avanzato (generics complessi, decoratori, namespace). Per casi edge, l'utente potrebbe ricevere errori di runtime invece di errori di sintassi.

---

## Verifica qualità

| Criterio | Stato |
|----------|-------|
| `npm test` — 84 test su motore e sandbox | ✅ PASS |
| `npm run lint` senza errori né warning | ✅ PASS |
| `tsc --noEmit` senza errori | ✅ PASS |
| `vite build` senza errori | ✅ PASS (warning chunk size Monaco è atteso) |
| Motore simulazione corretto | ✅ Payout verificati, stop conditions implementate |
| Monaco con intellisense su `Strategy` | ✅ Type definitions iniettate via `addExtraLib` |
| Persistenza localStorage | ✅ CRUD completo centralizzato in `strategyStore.ts` |
| Grafico P&L | ⚠️ Si aggiorna a fine simulazione (non spin-by-spin in modalità animata) |
