# AGENT_STATE — aggiornato: 2026-09-01 (sessione 6)

## Stato build
- test: PASS — `npm test` (vitest run) — 84 test, 2 file
- type-check: PASS — `npm run type-check`
- lint: PASS — `npm run lint` — 0 errori, 0 warning
- build: PASS — `npm run build` (warning chunk Monaco atteso, non è errore)

## Sessione corrente
- Tipo: FEATURE (documentazione, qualità, pubblicazione)
- Richiesta utente: "rendere il repository presentabile come progetto vetrina di sviluppo
  document-driven e AI-assisted, chiudendo i gap emersi in una revisione esterna" — 6 punti
  ordinati, un commit per punto
- Completato: sì, tutti e 6 i punti

## TODO aperti
- [ ] Asset orfani del template Vite — priorità: bassa — file: `src/assets/react.svg`,
  `src/assets/vite.svg`, `src/assets/hero.png`
  - Erano referenziati solo da `src/App.tsx`, rimosso in questa sessione. Ora nessun file li
    importa. Non rimossi perché fuori dal perimetro della richiesta: serve conferma utente.
- [ ] SessionHistory (sidebar) — priorità: bassa — file: `src/components/Sidebar/` (nuovo componente)
  - Persistenza risultati simulazioni passate in localStorage
  - KPI sintetici per sessione (net profit, win rate, spin totali, stop reason)
- [ ] Transpiler TypeScript più robusto — priorità: bassa — file: `src/engine/strategyRunner.ts`
  - Il transpiler regex-based non copre generics complessi, decoratori, namespace
  - Alternativa: monaco worker o libreria `sucrase`
  - I test in `src/engine/strategyRunner.test.ts` sono la rete di sicurezza per la sostituzione
- [ ] Vulnerabilità note nelle dipendenze — priorità: media — file: `package-lock.json`
  - `npm audit` segnala 7 vulnerabilità (postcss, vite) preesistenti a questa sessione e non
    introdotte da vitest. `npm audit fix` cambierebbe versioni: da valutare con l'utente.

## Decision log (ultime 5 decisioni significative)
| Data | Decisione | Alternativa scartata | Motivo |
|---|---|---|---|
| 2026-09-01 | `vitest` come unica devDependency nuova, test solo su `src/engine/` | Jest; oppure testing-library sui componenti | Riusa la config Vite esistente; il motore è dove un errore è silenzioso (numeri plausibili ma sbagliati) |
| 2026-09-01 | `config` in `App.tsx` derivato con `useMemo` da `baseConfig` + `maxSpins` | `useEffect` che ricopia `maxSpins` dentro `config` | Elimina l'errore `react-hooks/set-state-in-effect` e il render di rimbalzo, senza cambiare comportamento |
| 2026-09-01 | `activeTab` in `AnalyticsPanel` derivato da `multiRunResult` + ultima scelta esplicita | `useEffect` con `setActiveTab('multi')` | Stessa semantica osservabile (`multiRunResult` non torna mai null), lint verde |
| 2026-09-01 | Sandbox descritta come isolamento da accessi accidentali, non confine di sicurezza | Lasciare la formulazione precedente | Onestà tecnica: `new Function` con globali oscurati non contiene codice ostile, e non deve farlo — il codice è dell'utente, in locale, senza backend |
| 2026-09-01 | Prompt di generazione pubblicato in `docs/AGENT_PROMPT.md`, invariato salvo nota in testa | Riassumerlo nel README | Il valore vetrina del progetto è il prompt integrale; il README distingue i tre ruoli (prompt / contesto / stato) |

## File modificati questa sessione
- `docs/AGENT_PROMPT.md` — created: copia del prompt di generazione + nota introduttiva
- `LICENSE` — created: MIT, Lorenzo Bartolini 2026
- `src/engine/rouletteEngine.test.ts` — created: 70 test su payout (14), spinWheel (38, uno per numero + estremi), runSimulation (10), computeMultiRunResult (8)
- `src/engine/strategyRunner.test.ts` — created: 14 test su contratto (6), compilazione ed esecuzione (3), errori runtime di getBets (4), sintassi (1)
- `README.md` — modified: ruoli dei documenti, multi-run e preset, sandbox riformulata, comandi, License
- `CLAUDE.md` — modified: comandi, convenzioni (test + no effect di sincronizzazione), struttura, note architetturali
- `AGENT_REPORT.md` — modified: ADDED_DEP vitest, file di test, tabella Verifica qualità con test e lint
- `AGENT_STATE.md` — modified: questo file
- `package.json` / `package-lock.json` — modified: devDependency `vitest`, script `test`
- `src/engine/strategyRunner.ts` — modified: commenti sull'isolamento riformulati, 4 `no-useless-escape`, direttiva eslint inutile rimossa
- `src/components/App.tsx` — modified: `config` derivato con `useMemo`, effect di sincronizzazione rimosso
- `src/components/AnalyticsPanel/AnalyticsPanel.tsx` — modified: `activeTab` derivato, effect rimosso
- `src/App.tsx` — deleted: componente demo del template Vite, non importato da nessuno
- `src/App.css` — deleted: stili del componente demo
- `../CLAUDE.md` (fuori dal repository) — modified: Passo 9 include `npm test` nel quality gate

## Note per la prossima sessione
- Il quality gate è ora a tre comandi: `npm test`, `npm run type-check`, `npm run build`.
  `npm run lint` è verde: mantienilo tale correggendo i problemi, non disabilitando regole.
- I test del motore sono la rete di sicurezza per qualsiasi modifica a `src/engine/`. Se cambi
  payout, condizioni di stop o statistiche multi-run, aggiorna prima i test.
- `docs/AGENT_PROMPT.md` è una copia: se modifichi `../CLAUDE.md`, riallinea la copia (e viceversa).
  L'unica differenza attesa fra i due file è la nota introduttiva di 6 righe in testa alla copia.
- La rimozione di `src/App.tsx` non ha toccato `src/assets/`: quei tre file sono ora orfani.
- Multi-run: il pulsante `×N` (N da 2 a 10.000, default 100) esegue N simulazioni istantanee.
  I risultati multi-run non resettano la simulazione singola: i due tab sono indipendenti.
