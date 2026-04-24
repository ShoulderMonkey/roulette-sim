# AGENT_STATE — aggiornato: 2026-04-24 (sessione 2)

## Stato build
- type-check: PASS (`npm run type-check` — script aggiunto in questa sessione)
- build: PASS (`npm run build` — warning chunk Monaco atteso, non è errore)

## Sessione corrente
- Tipo: FEATURE (breaking change approvato dall'utente)
- Richiesta utente: "avrei aggiunto il campo betWon nella sessionBet piuttosto che nel context"
- Breaking change: introdotto `SpinBets { bets, won }`, rimosso `previousBetWon` da `StrategyContext`, `sessionBets: Bet[][]` → `sessionBets: SpinBets[]`
- Completato: sì

## TODO aperti
- [ ] SessionHistory (sidebar) — priorità: bassa — file: `src/components/Sidebar/` (nuovo componente da creare)
  - Persistenza risultati simulazioni passate in localStorage
  - KPI sintetici per sessione (net profit, win rate, spin totali, stop reason)
- [ ] Transpiler TypeScript più robusto — priorità: bassa — file: `src/engine/strategyRunner.ts`
  - Il transpiler regex-based non copre generics complessi, decoratori, namespace
  - Alternativa: monaco worker o libreria `sucrase`

## Decision log (ultime 5 decisioni significative)
| Data | Decisione | Alternativa scartata | Motivo |
|---|---|---|---|
| 2026-04-24 | `liveRecords` state separato in App.tsx per P&L real-time | Aggiornare `finalResult` ad ogni tick | Evita ricalcolo statistiche complete ad ogni spin |
| 2026-04-24 | `tsc -p tsconfig.app.json --noEmit` per type-check | `tsc --noEmit` senza -p | Usa tsconfig corretto per il codice src/ |
| prev | CSS Modules uniformi | Tailwind | Nessuna configurazione aggiuntiva richiesta |
| prev | Transpiler regex-based per strategyRunner | typescript npm package / monaco worker | Zero dipendenze extra, copre i casi d'uso tipici |
| prev | `useRef` + `useState` ibrido per loop simulazione | Solo useState | Evita re-render ad ogni spin in modalità istantanea |

## File modificati questa sessione
- `package.json` — modified: aggiunto script `type-check`
- `src/components/App.tsx` — modified: aggiunto `liveRecords` state, propagato agli spin handler
- `src/components/AnalyticsPanel/AnalyticsPanel.tsx` — modified: aggiunto prop `liveRecords` per P&L real-time
- `src/components/EditorPanel/StrategyDocs.tsx` — created: documentazione interattiva strategie
- `src/components/EditorPanel/StrategyDocs.module.css` — created: stili documentazione
- `src/components/EditorPanel/EditorPanel.tsx` — modified: tab switcher Editor/Docs, integrazione StrategyDocs
- `src/components/EditorPanel/EditorPanel.module.css` — modified: stili tab bar
- `roulette-sim/CLAUDE.md` — created: contesto stabile per Claude Code
- `roulette-sim/AGENT_STATE.md` — created: questo file

## Note per la prossima sessione
- Il progetto è funzionante e completo per tutti i criteri di qualità del rubric
- Il grafico P&L è ora real-time anche in modalità animata (spin-by-spin)
- Il TODO più richiesto dall'utente finale è probabilmente SessionHistory
- `src/App.tsx` e `src/App.css` nella root di src/ sono residui del template Vite originale
  (non usati — main.tsx importa da `./components/App`) — possono essere rimossi se necessario
