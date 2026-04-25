# AGENT_STATE — aggiornato: 2026-04-25 (sessione 4)

## Stato build
- type-check: PASS
- build: PASS (warning chunk Monaco atteso, non è errore)

## Sessione corrente
- Tipo: FEATURE
- Richiesta utente: "crea un preset delle strategie più utilizzate e popolari e visualizziamole tra le strategie salvate"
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
| 2026-04-25 | Preset come costanti statiche (non in localStorage) | Salvarli in localStorage al primo avvio | Evita duplicati, reset-proof, sempre aggiornati |
| 2026-04-25 | `onLoadPreset(code: string)` separato da `onLoad(strategy)` | Riutilizzare onLoad con id vuoto | Semantica esplicita, nessuna ambiguità nell'activeStrategyId |
| 2026-04-25 | Loop sincrono in setTimeout(0) per multi-run | Web Worker | Semplicità; 10k×500 spin ≈ <100ms, nessun bisogno di worker |
| 2026-04-25 | Max 50 curve visibili nel grafico overlay (campionate) | Tutte le curve | Performance recharts; oltre 50 curve diventano illeggibili |
| 2026-04-24 | `liveRecords` state separato in App.tsx per P&L real-time | Aggiornare `finalResult` ad ogni tick | Evita ricalcolo statistiche complete ad ogni spin |

## File modificati questa sessione
- `src/examples/presets.ts` — created: 8 preset strategie popolari (Flat Betting, Martingala, D'Alembert, Fibonacci, Paroli, Labouchère, Oscar's Grind, James Bond)
- `src/components/Sidebar/StrategyLibrary.tsx` — modified: sezione preset (sola lettura) + prop `onLoadPreset`
- `src/components/Sidebar/StrategyLibrary.module.css` — modified: stili `.sectionLabel`, `.loadBtn`, `.root`
- `src/components/Sidebar/Sidebar.tsx` — modified: prop `onLoadPreset` passthrough
- `src/components/App.tsx` — modified: handler `handleLoadPreset`

## Note per la prossima sessione
- Multi-run: il pulsante `×N` (N configurabile, default 100, max 10.000) esegue N simulazioni istantanee
- I risultati multi-run non resettano la simulazione singola: i due tab sono indipendenti
- `src/App.tsx` e `src/App.css` nella root di src/ sono residui del template Vite (non usati)
