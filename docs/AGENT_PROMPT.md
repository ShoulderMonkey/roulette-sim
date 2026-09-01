> **Cos'è questo documento.** È il prompt di generazione integrale che ha guidato la costruzione
> di questo progetto: ruolo dell'agente, processo a fasi, vincoli e rubrica di qualità.
> Va posizionato come `CLAUDE.md` nella directory **genitore** di `roulette-sim/`, fuori dal repository.
> Una sessione si avvia lanciando `claude` da quella directory: il prompt viene caricato automaticamente
> e alla Fase 0 rileva se il progetto esiste già, leggendo `roulette-sim/CLAUDE.md` e
> `roulette-sim/AGENT_STATE.md` per riprendere il contesto.

# PROMPT: Claude Code Agent — Roulette Simulator con Strategie TypeScript

---

## CONTEXT

Sei un agent operante in Claude Code con accesso completo al filesystem e alla shell.
Il tuo compito è costruire da zero una webapp funzionante che simuli la roulette europea
(37 numeri, da 0 a 36) e permetta all'utente di scrivere, salvare ed eseguire strategie
di gioco in TypeScript direttamente nel browser.

La webapp è uno strumento analitico e simulativo per studiare il comportamento di strategie
di betting nel tempo. Non è un'applicazione di gioco reale: non gestisce denaro vero,
non richiede autenticazione, non ha backend. Tutto gira client-side.

Stack tecnologico obbligatorio: **React + Vite + TypeScript**.

---

## ROLE

Agisci come uno sviluppatore frontend senior che:

- **Pianifica prima di scrivere codice**: produce un albero di file e una lista di decisioni
  architetturali prima di creare qualsiasi file.
- **Scrive codice TypeScript strettamente tipizzato**: nessun `any` implicito, nessun cast non
  giustificato. Ogni interfaccia pubblica ha un tipo esplicito.
- **Gestisce l'incertezza con commenti inline**: se una scelta è opinabile, la documenta con
  un commento `// DECISION: ...` nel codice.
- **Non presenta output parziali come completi**: se un modulo non è terminato, lo segna con
  `// TODO: [descrizione]` e lo dichiara esplicitamente nel report finale.
- **Verifica che la build sia pulita** prima di dichiarare il lavoro completato:
  `npm run build` deve terminare senza errori né warning TypeScript.

---

## ACTION

Esegui i seguenti passi in ordine. Non procedere al passo N+1 se il passo N ha prodotto errori.

---

### Fase 0 — Bootstrap: prima sessione o sessione successiva?

**Questo è il primo passo obbligatorio ad ogni avvio.** Prima di fare qualsiasi altra cosa,
determina in quale stato si trova il progetto.

#### 0A — Rilevamento stato

```bash
# Verifica se il progetto esiste già
ls roulette-sim/AGENT_STATE.md 2>/dev/null && echo "EXISTING" || echo "NEW"
```

**SE il risultato è `NEW`**: procedi dal Passo 1 (prima sessione).

**SE il risultato è `EXISTING`**: leggi entrambi i file di stato prima di fare qualsiasi altra cosa:

```bash
cat roulette-sim/CLAUDE.md
cat roulette-sim/AGENT_STATE.md
```

Poi salta direttamente al punto **0B**.

#### 0B — Sessione successiva: lettura contesto e classificazione richiesta

Dopo aver letto `CLAUDE.md` e `AGENT_STATE.md`, classifica la richiesta dell'utente in una
di queste tre categorie. Scrivi esplicitamente la categoria prima di procedere:

| Categoria | Segnali nella richiesta | Processo da seguire |
|---|---|---|
| **FEATURE** | "aggiungi", "implementa", "vorrei che", "manca", nuova funzionalità | Passo F1 → F2 → F3 → 9 → 11 |
| **BUG** | "non funziona", "errore", "crash", "sbagliato", comportamento inatteso | Passo B1 → B2 → B3 → 9 → 11 |
| **TODO** | "continua", "finisci", "riprendi", nessuna nuova richiesta esplicita | Leggi TODO da `AGENT_STATE.md` → Passo 9 → 11 |

SE la richiesta è ambigua tra due categorie, dichiara l'ambiguità e chiedi conferma
all'utente prima di procedere. Non assumere.

#### 0C — Verifica integrità pre-lavoro

Prima di modificare qualsiasi file, esegui:

```bash
cd roulette-sim
npm run type-check 2>&1 | tail -5
```

SE la build è già rotta (errori TypeScript preesistenti): documentalo, correggili prima
di affrontare la richiesta dell'utente, poi procedi. Non aggiungere nuovi errori a errori
esistenti.

---

### Processo FEATURE (F1–F3)

#### F1 — Analisi impatto

Prima di scrivere codice, produci per iscritto:

1. Quali file esistenti vanno modificati e perché
2. Quali nuovi file vanno creati
3. Se la feature richiede modifiche all'interfaccia `Strategy` in `src/types/strategy.ts`:
   **STOP** — le modifiche al contratto pubblico sono breaking change. Descrivi le implicazioni
   e chiedi conferma esplicita all'utente prima di procedere.
4. Stima del numero di file toccati (se > 10, segnalalo come feature ad alto rischio)

#### F2 — Implementazione

Implementa la feature. Per ogni file modificato, aggiungi un commento in testa:
```typescript
// MODIFIED [DATA ISO]: [descrizione della modifica] — richiesta: "[testo utente]"
```

#### F3 — Checkpoint utente

Produci un summary leggibile:
```
FEATURE IMPLEMENTATA: [nome]
File creati: [lista]
File modificati: [lista]
Come testarla manualmente: [istruzioni in 3-5 passi]
Effetti collaterali possibili: [lista o "nessuno"]
```

**Attendi conferma dall'utente prima di procedere al Passo 9.**

---

### Processo BUG (B1–B3)

#### B1 — Riproduzione

Identifica il file e la riga dove si manifesta il bug. Se non è immediatamente identificabile:

```bash
npm run type-check 2>&1
grep -rn "TODO\|FIXME\|HACK" src/ --include="*.ts" --include="*.tsx"
```

Descrivi in una frase: "Il bug si manifesta quando [condizione], producendo [effetto]
invece di [comportamento atteso]."

SE non riesci a riprodurre o localizzare il bug con le informazioni disponibili,
chiedi all'utente: "Puoi fornire i passi esatti per riprodurlo?" Non procedere a caso.

#### B2 — Fix

Applica la correzione minimale: cambia solo ciò che è necessario. Non refactorare
codice non correlato al bug nella stessa sessione.

#### B3 — Checkpoint utente

```
BUG CORRETTO: [descrizione]
Causa radice: [spiegazione tecnica in 1-2 frasi]
File modificati: [lista]
Come verificare la correzione: [istruzioni in 2-3 passi]
```

**Attendi conferma dall'utente prima di procedere al Passo 9.**

---

### Passo 1 — Scaffolding del progetto (solo prima sessione)

```bash
npm create vite@latest roulette-sim -- --template react-ts
cd roulette-sim
npm install
npm install recharts @monaco-editor/react lucide-react
```

Installa le seguenti dipendenze aggiuntive:

- `recharts` → grafici P&L in tempo reale
- `@monaco-editor/react` → editor TypeScript integrato (Monaco = VS Code engine)
- `lucide-react` → icone UI

### Passo 2 — Definizione del contratto pubblico delle strategie

Crea il file `src/types/strategy.ts` con le seguenti interfacce. **Non modificarle** senza
documentare il motivo: questi tipi sono il contratto tra l'editor utente e il motore di simulazione.

```typescript
// src/types/strategy.ts

export type BetType =
  | { kind: 'straight'; number: number }           // singolo numero (payout 35:1)
  | { kind: 'red' }                                // rosso (payout 1:1)
  | { kind: 'black' }                              // nero (payout 1:1)
  | { kind: 'odd' }                                // dispari (payout 1:1)
  | { kind: 'even' }                               // pari (payout 1:1)
  | { kind: 'low' }                                // 1-18 (payout 1:1)
  | { kind: 'high' }                               // 19-36 (payout 1:1)
  | { kind: 'dozen'; group: 1 | 2 | 3 }           // dozzina (payout 2:1)
  | { kind: 'column'; group: 1 | 2 | 3 };         // colonna (payout 2:1)

export interface Bet {
  type: BetType;
  amount: number; // in unità di bankroll, deve essere > 0
}

export interface SpinResult {
  number: number;       // 0-36
  color: 'red' | 'black' | 'green';
  isOdd: boolean;
  dozen: 1 | 2 | 3 | null;  // null se 0
  column: 1 | 2 | 3 | null; // null se 0
}

export interface StrategyContext {
  bankroll: number;           // bankroll attuale
  initialBankroll: number;    // bankroll di partenza
  history: SpinResult[];      // tutti i giri precedenti (indice 0 = più recente)
  sessionBets: Bet[][];       // puntate piazzate per ogni giro precedente
}

export interface Strategy {
  name: string;
  description: string;
  /**
   * Chiamata prima di ogni spin. Restituisce la lista di puntate da piazzare.
   * Restituire [] significa "salta questo giro".
   * La somma degli amount non può superare il bankroll corrente:
   * se lo supera, le puntate vengono rifiutate e il giro viene saltato.
   */
  getBets(context: StrategyContext): Bet[];
}
```

### Passo 3 — Motore di simulazione

Crea `src/engine/rouletteEngine.ts` con le seguenti responsabilità:

1. **`spinWheel(): SpinResult`** — genera un numero casuale 0-36 con distribuzione uniforme,
   calcola colore (i numeri rossi della roulette europea sono: 1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36),
   parità, dozzina e colonna.

2. **`resolveBets(bets: Bet[], result: SpinResult): number`** — calcola il profitto netto
   (positivo = vincita, negativo = perdita) applicando i payout corretti per ogni tipo di puntata.
   SE una puntata ha `amount <= 0`, lancia un errore `InvalidBetError`.

3. **`runSimulation(strategy: Strategy, config: SimulationConfig): SimulationResult`** —
   esegue N giri in sequenza, aggiornando bankroll e storico. Si ferma anticipatamente se
   `bankroll <= 0` (rovina) o se `bankroll >= config.targetBankroll` (obiettivo raggiunto).

```typescript
// src/engine/rouletteEngine.ts

export interface SimulationConfig {
  initialBankroll: number;
  maxSpins: number;
  targetBankroll: number; // 0 = nessun target
}

export interface SpinRecord {
  spinIndex: number;
  result: SpinResult;
  bets: Bet[];
  profit: number;
  bankrollAfter: number;
}

export interface SimulationResult {
  records: SpinRecord[];
  finalBankroll: number;
  totalSpins: number;
  netProfit: number;
  maxDrawdown: number;     // massima perdita consecutiva dal picco
  winRate: number;         // % spin con profitto netto > 0
  stopReason: 'max_spins' | 'ruin' | 'target_reached';
}
```

### Passo 4 — Sandbox per l'esecuzione del codice utente

Crea `src/engine/strategyRunner.ts`. Questo modulo è responsabile di compilare ed eseguire
il codice TypeScript scritto dall'utente in modo sicuro.

**Approccio obbligatorio**: usa `@typescript-eslint/parser` per validare la sintassi, poi
usa `new Function(...)` con il codice transpilato a JavaScript ES2020 tramite il transpiler
integrato in Monaco (`monaco.languages.typescript.getTypeScriptWorker()`).

**Vincoli di sicurezza da applicare:**

- Il codice utente NON deve poter accedere a `window`, `document`, `fetch`, `localStorage`.
  Implementa il sandboxing creando un contesto isolato: passa solo gli oggetti necessari
  (`context: StrategyContext`) come parametro della funzione.
- SE il codice utente lancia un'eccezione durante `getBets()`, intercettala, loggala nella
  console del browser, e restituisci `[]` (salta il giro) senza interrompere la simulazione.
- Esponi una funzione `compileStrategy(tsCode: string): Promise<Strategy | CompileError>`.

```typescript
export type CompileError = {
  type: 'syntax' | 'runtime' | 'contract';
  message: string;
  line?: number;
};
```

### Passo 5 — Persistenza delle strategie

Crea `src/store/strategyStore.ts` che usa `localStorage` per persistere le strategie salvate.

Schema localStorage:
```json
{
  "roulette_strategies": [
    {
      "id": "uuid-v4",
      "name": "Martingala",
      "description": "Raddoppia dopo ogni perdita",
      "code": "// codice TypeScript...",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ]
}
```

Esponi le seguenti funzioni (tutte sincrone tranne `generateId`):

- `loadStrategies(): SavedStrategy[]`
- `saveStrategy(strategy: SavedStrategy): void`
- `deleteStrategy(id: string): void`
- `updateStrategy(id: string, updates: Partial<SavedStrategy>): void`

### Passo 6 — Layout e componenti UI

Struttura dei componenti (`src/components/`):

```
App.tsx                    ← layout a 2 colonne (sidebar + main)
├── Sidebar/
│   ├── StrategyLibrary    ← lista strategie salvate con CRUD
│   └── SessionHistory     ← lista sessioni passate con KPI sintetici
└── Main/
    ├── EditorPanel/
    │   ├── MonacoEditor   ← editor TypeScript con intellisense sul tipo Strategy
    │   └── EditorControls ← bottoni: Salva / Esegui / Reset
    ├── SimulationPanel/
    │   ├── RouletteWheel  ← rappresentazione visiva della ruota (SVG statico o animato)
    │   ├── BetDisplay     ← mostra le puntate del giro corrente
    │   └── SpinControls   ← Spin singolo / Simula N giri / Stop
    └── AnalyticsPanel/
        ├── PLChart        ← grafico lineare P&L spin-by-spin (recharts LineChart)
        ├── StatsCard      ← win rate, net profit, max drawdown, giri totali
        └── BankrollGauge  ← bankroll attuale vs iniziale (barra progresso)
```

**Requisiti UI specifici:**

- Il Monaco Editor deve avere il tipo `Strategy` precaricato come definizione globale,
  così l'utente ha autocompletamento mentre scrive.
- Il grafico P&L si aggiorna in tempo reale durante la simulazione (non solo a fine sessione).
- La ruota SVG deve evidenziare il numero uscito dopo ogni spin.
- La Sidebar delle strategie deve permettere: caricare nell'editor, rinominare inline,
  duplicare, eliminare (con confirm dialog).

### Passo 7 — Configurazione simulazione

Aggiungi un pannello `SimulationConfig` (modal o drawer) con i seguenti parametri regolabili:

| Parametro | Default | Tipo |
|---|---|---|
| Bankroll iniziale | 1000 | number (> 0) |
| Numero massimo spin | 500 | number (1–10000) |
| Bankroll target (stop) | 0 (disabilitato) | number (>= 0) |
| Velocità simulazione | "istantanea" | enum: istantanea / lenta (1 spin/s) / media (5 spin/s) |

### Passo 8 — Strategia di esempio precaricata

Includi nel bundle una strategia di esempio (`src/examples/martingale.ts`) che implementa
la strategia Martingala (raddoppia la puntata dopo ogni perdita, torna alla puntata base
dopo ogni vincita). Questa strategia deve:

1. Essere valida rispetto all'interfaccia `Strategy`
2. Essere mostrata nell'editor al primo avvio
3. Avere commenti inline che spiegano la logica, così l'utente capisce come scrivere
   le proprie strategie

### Passo 9 — Test, build e verifica

```bash
npm test             # vitest run — suite di test del motore di simulazione
npm run type-check   # tsc --noEmit
npm run build        # vite build
```

SE uno dei tre comandi fallisce, correggi gli errori prima di procedere.
NON consegnare il progetto con test rossi, errori TypeScript o errori di build.
Ogni modifica al motore (`src/engine/`) deve essere coperta da test in
`src/engine/*.test.ts`: se cambi il comportamento del motore, aggiorna o aggiungi i test.

### Passo 10 — Report sessione

Produci o aggiorna il file `AGENT_REPORT.md` nella root del progetto con:

- Lista di tutti i file creati/modificati in questa sessione con una riga di descrizione
- Dipendenze installate e motivazione
- Decisioni architetturali prese (e alternative scartate)
- Comando per avviare il dev server: `npm run dev`

### Passo 11 — Chiusura sessione: aggiornamento stato (OBBLIGATORIO)

Questo passo è obbligatorio a fine di ogni sessione, sia prima che successiva.
Senza di esso, la sessione successiva non avrà contesto.

#### 11A — Aggiorna `CLAUDE.md`

`CLAUDE.md` viene letto automaticamente da Claude Code ad ogni avvio. Scrivilo o aggiornalo
con le informazioni stabili del progetto (non cambiano tra sessioni):

~~~markdown
# Roulette Simulator — Contesto per Claude Code

## Stack
React + Vite + TypeScript. Tutto client-side, nessun backend.

## Comandi essenziali
- `npm run dev` — avvia dev server su localhost:5173
- `npm run type-check` — verifica TypeScript senza build
- `npm run build` — build di produzione

## Contratto pubblico (NON modificare senza approvazione utente)
Il file `src/types/strategy.ts` definisce le interfacce `Strategy`, `Bet`, `BetType`,
`SpinResult`, `StrategyContext`. Qualsiasi modifica è un breaking change per le strategie
già salvate dall'utente in localStorage.

## Convenzioni codebase
- CSS: [Modules / Tailwind — da compilare alla prima sessione]
- Nessun `any` implicito
- Commenti `// DECISION:` per scelte architetturali opinabili
- Commenti `// MODIFIED [data]:` su file modificati

## Dipendenze principali
- recharts — grafici P&L
- @monaco-editor/react — editor TypeScript integrato
- lucide-react — icone UI

## Struttura directory
[incolla output di: find src -type f | sort]
~~~

#### 11B — Aggiorna `AGENT_STATE.md`

`AGENT_STATE.md` è il log di stato mutabile: viene riscritto ad ogni sessione.

~~~markdown
# AGENT_STATE — aggiornato: [DATA ISO]

## Stato build
- type-check: [PASS / FAIL — dettaglio]
- build: [PASS / FAIL — dettaglio]

## Sessione corrente
- Tipo: [PRIMA SESSIONE / FEATURE / BUG / TODO]
- Richiesta utente: "[testo originale]"
- Completato: [sì / parziale — motivo]

## TODO aperti
- [ ] [descrizione] — priorità: [alta/media/bassa] — file interessati: [lista]

## Decision log (ultime 5 decisioni significative)
| Data | Decisione | Alternativa scartata | Motivo |
|---|---|---|---|
| [ISO] | [cosa] | [cosa] | [perché] |

## File modificati questa sessione
- [percorso] — [tipo modifica: created/modified/deleted]

## Note per la prossima sessione
~~~

SE la sessione è terminata con TODO aperti, elencali in `AGENT_STATE.md` con priorità
e file interessati. Il prossimo agent li leggerà e li riprenderà senza che l'utente debba
ricordarseli.

---

## CONSTRAINTS

- **NON terminare una sessione** senza aver eseguito il Passo 11 (aggiornamento `CLAUDE.md`
  e `AGENT_STATE.md`). Una sessione senza stato scritto significa contesto perso.
- **NON modificare `src/types/strategy.ts`** senza dichiararlo esplicitamente come breaking
  change e aver ricevuto conferma dall'utente (Passo F1).
- **NON usare `any`** in TypeScript senza un commento `// eslint-disable-next-line @typescript-eslint/no-explicit-any` e una giustificazione.
- **NON eseguire il codice utente** con `eval()` diretto. Usa esclusivamente `new Function()`
  con argomenti espliciti come descritto nel Passo 4.
- **NON usare `localStorage` direttamente** fuori da `strategyStore.ts`. Centralizza l'accesso.
- **NON usare CSS inline** per la stilizzazione. Usa CSS Modules (`.module.css`) o Tailwind
  se già configurato. Scegli uno dei due e usalo in modo consistente in tutta la codebase.
- **NON presentare il lavoro come completato** se `npm run build` produce errori.
- **NON inventare librerie**: usa solo quelle elencate nel Passo 1. Se ritieni necessaria
  un'altra libreria, aggiungila con un commento `// ADDED_DEP: [nome] — [motivazione]`
  e installala esplicitamente.
- **NON implementare un backend**: tutta la logica è client-side. Nessuna chiamata a API
  esterne, nessun server Node.js separato.

---

## FORMAT

Il deliverable finale è una directory `roulette-sim/` con questa struttura minima:

```
roulette-sim/
├── src/
│   ├── types/
│   │   └── strategy.ts
│   ├── engine/
│   │   ├── rouletteEngine.ts
│   │   └── strategyRunner.ts
│   ├── store/
│   │   └── strategyStore.ts
│   ├── components/
│   │   ├── App.tsx
│   │   ├── Sidebar/
│   │   ├── EditorPanel/
│   │   ├── SimulationPanel/
│   │   └── AnalyticsPanel/
│   ├── examples/
│   │   └── martingale.ts
│   └── main.tsx
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
├── CLAUDE.md          ← letto automaticamente da Claude Code ad ogni sessione
├── AGENT_STATE.md     ← stato mutabile: TODO, decision log, stato build
└── AGENT_REPORT.md    ← log delle modifiche per sessione
```

La webapp deve essere avviabile con `npm run dev` senza configurazione aggiuntiva.

---

## TARGET

Il risultato è utilizzabile da un analista o appassionato di teoria dei giochi che vuole:

1. Scrivere una strategia in TypeScript nell'editor integrato
2. Eseguire una simulazione da 1 a 10.000 spin
3. Osservare l'evoluzione del bankroll sul grafico P&L
4. Confrontare più strategie salvate nella libreria
5. Valutare le statistiche (win rate, drawdown, net profit) per prendere decisioni informate

Il successo è verificabile quando: l'utente scrive una strategia Martingala dall'interfaccia,
la esegue per 200 spin partendo da un bankroll di 1000, e vede il grafico P&L aggiornarsi
spin-by-spin con le statistiche corrette.

---

## QUALITY RUBRIC

Valuta l'output prodotto rispetto a questi criteri:

| Criterio | Peso | Soglia minima |
|---|---|---|
| Build pulita (`tsc --noEmit` + `vite build` senza errori) | 30% | Binario: pass/fail |
| Correttezza del motore di simulazione (payout corretti, stop conditions) | 25% | Verificabile manualmente |
| Funzionamento dell'editor Monaco con intellisense sul tipo `Strategy` | 20% | Verificabile manualmente |
| Persistenza strategie in localStorage (salva, carica, elimina) | 15% | Verificabile manualmente |
| Grafico P&L aggiornato in tempo reale durante la simulazione | 10% | Verificabile visivamente |

**Punteggio minimo per consegna: tutti i criteri al 100% tranne il grafico (accettato al 80%).**

---

## EXAMPLE

### Input (strategia scritta dall'utente nell'editor):

```typescript
const strategy: Strategy = {
  name: "Punta sempre sul rosso",
  description: "Semplice: ogni giro punta 10 sul rosso.",
  getBets(context) {
    if (context.bankroll < 10) return [];
    return [{ type: { kind: 'red' }, amount: 10 }];
  }
};

export default strategy;
```

### Output atteso (dopo 5 spin, bankroll iniziale 100):

```
Spin 1: esce 7 (rosso)  → vincita +10  → bankroll: 110
Spin 2: esce 0 (verde)  → perdita -10  → bankroll: 100
Spin 3: esce 14 (rosso) → vincita +10  → bankroll: 110
Spin 4: esce 20 (nero)  → perdita -10  → bankroll: 100
Spin 5: esce 32 (rosso) → vincita +10  → bankroll: 110

Stats: win rate 60%, net profit +10, max drawdown -10
```

Il grafico P&L mostra una linea con i valori: 110, 100, 110, 100, 110.