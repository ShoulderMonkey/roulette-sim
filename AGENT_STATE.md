# AGENT_STATE — aggiornato: 2026-04-25 (sessione 3)

## Stato build
- type-check: PASS
- build: PASS (warning chunk Monaco atteso, non è errore)

## Sessione corrente
- Tipo: FEATURE
- Richiesta utente: "aggiungi la funzionalità che permetta di eseguire più simulazioni contemporaneamente"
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
| 2026-04-25 | Loop sincrono in setTimeout(0) per multi-run | Web Worker | Semplicità; 10k×500 spin ≈ <100ms, nessun bisogno di worker |
| 2026-04-25 | Max 50 curve visibili nel grafico overlay (campionate) | Tutte le curve | Performance recharts; oltre 50 curve diventano illeggibili |
| 2026-04-25 | Auto-switch al tab Multi-run al termine del calcolo | Nessun auto-switch | UX più fluida — l'utente vede subito i risultati |
| 2026-04-24 | `liveRecords` state separato in App.tsx per P&L real-time | Aggiornare `finalResult` ad ogni tick | Evita ricalcolo statistiche complete ad ogni spin |
| 2026-04-24 | `tsc -p tsconfig.app.json --noEmit` per type-check | `tsc --noEmit` senza -p | Usa tsconfig corretto per il codice src/ |

## File modificati questa sessione
- `src/engine/rouletteEngine.ts` — modified: aggiunti `MultiRunResult`, `computeMultiRunResult`
- `src/components/App.tsx` — modified: stato multi-run (`numRuns`, `isMultiRunning`, `multiRunResult`), handler `handleMultiRun`
- `src/components/SimulationPanel/SpinControls.tsx` — modified: pulsante `×N` multi-run, input N run
- `src/components/SimulationPanel/SpinControls.module.css` — modified: stile `.multiRun`
- `src/components/SimulationPanel/SimulationPanel.tsx` — modified: nuove prop multi-run passthrough
- `src/components/AnalyticsPanel/AnalyticsPanel.tsx` — modified: tab toggle Singola/Multi-run
- `src/components/AnalyticsPanel/AnalyticsPanel.module.css` — modified: stili tab bar
- `src/components/AnalyticsPanel/MultiRunChart.tsx` — created: grafico overlay traiettorie P&L
- `src/components/AnalyticsPanel/MultiRunChart.module.css` — created
- `src/components/AnalyticsPanel/MultiRunStats.tsx` — created: stats aggregate (ruin rate, mediana, p10/p90)
- `src/components/AnalyticsPanel/MultiRunStats.module.css` — created

## Note per la prossima sessione
- Multi-run: il pulsante `×N` (N configurabile, default 100, max 10.000) esegue N simulazioni istantanee
- I risultati multi-run non resettano la simulazione singola: i due tab sono indipendenti
- `src/App.tsx` e `src/App.css` nella root di src/ sono residui del template Vite (non usati)
