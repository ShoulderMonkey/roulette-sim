// src/components/EditorPanel/StrategyDocs.tsx
// MODIFIED 2026-04-24: created — documentazione interattiva per la scrittura di strategie
import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import styles from './StrategyDocs.module.css';

interface StrategyDocsProps {
  onInsertSnippet?: (code: string) => void;
}

// ---------------------------------------------------------------------------
// Snippet di esempio
// ---------------------------------------------------------------------------
const SNIPPETS: { title: string; description: string; code: string }[] = [
  {
    title: 'Struttura base',
    description: 'Template minimo obbligatorio per ogni strategia',
    code: `const strategy: Strategy = {
  name: "La mia strategia",
  description: "Descrizione breve",
  getBets(context: StrategyContext): Bet[] {
    const { bankroll } = context;
    if (bankroll < 10) return []; // salta se non hai abbastanza
    return [
      { type: { kind: 'red' }, amount: 10 }
    ];
  }
};
export default strategy;`,
  },
  {
    title: 'Martingala (rosso)',
    description: 'Raddoppia dopo ogni perdita, torna alla base dopo vincita',
    code: `const BASE_BET = 10;
let currentBet = BASE_BET;

const strategy: Strategy = {
  name: "Martingala sul rosso",
  description: "Raddoppia la puntata ad ogni perdita",
  getBets(context: StrategyContext): Bet[] {
    const { bankroll, sessionBets } = context;

    // sessionBets[0].won = true se l'ultimo giro è stato vincente
    if (sessionBets.length > 0 && !sessionBets[0].won) {
      currentBet *= 2;        // raddoppia dopo una perdita
    } else {
      currentBet = BASE_BET;  // torna alla base dopo vincita o al primo giro
    }

    if (currentBet > bankroll) return [];
    return [{ type: { kind: 'red' }, amount: currentBet }];
  }
};
export default strategy;`,
  },
  {
    title: 'Punta su numeri consecutivi',
    description: 'Copre 5 numeri "straight" con puntata divisa',
    code: `const strategy: Strategy = {
  name: "Cinque numeri fissi",
  description: "Punta sempre su 1, 7, 14, 21, 28",
  getBets(context: StrategyContext): Bet[] {
    const { bankroll } = context;
    const numbers = [1, 7, 14, 21, 28];
    const amountEach = 5;
    if (bankroll < amountEach * numbers.length) return [];
    return numbers.map(n => ({
      type: { kind: 'straight', number: n },
      amount: amountEach
    }));
  }
};
export default strategy;`,
  },
  {
    title: 'Usa previousBankroll e history[0]',
    description: 'Mostra come leggere il giro precedente e il profitto dell\'ultimo spin',
    code: `const BASE_BET = 10;

const strategy: Strategy = {
  name: "Adattiva sul profitto",
  description: "Usa sessionBets e history per decidere la puntata",
  getBets(context: StrategyContext): Bet[] {
    const { bankroll, previousBankroll, history, sessionBets } = context;

    // Al primo giro non abbiamo dati precedenti
    if (sessionBets.length === 0 || history.length === 0) {
      return [{ type: { kind: 'red' }, amount: BASE_BET }];
    }

    const lastResult = history[0];          // SpinResult più recente
    const lastWon = sessionBets[0].won;     // esito giro precedente

    // Profitto netto dell'ultimo spin (richiede previousBankroll)
    const lastProfit = previousBankroll !== null
      ? bankroll - previousBankroll
      : 0;

    // Se abbiamo perso, aumenta del 50%; punta contro il colore uscito
    const bet = lastWon ? BASE_BET : BASE_BET * 1.5;
    const kind = lastResult.color === 'red' ? 'black' : 'red';

    if (bet > bankroll) return [];
    return [{ type: { kind }, amount: bet }];
  }
};
export default strategy;`,
  },
];

// ---------------------------------------------------------------------------
// Sezioni documentazione
// ---------------------------------------------------------------------------

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <button className={styles.copyBtn} onClick={handleCopy} title="Copia negli appunti">
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Componente principale
// ---------------------------------------------------------------------------

export function StrategyDocs({ onInsertSnippet }: StrategyDocsProps) {
  return (
    <div className={styles.container}>

      {/* ------------------------------------------------------------------ */}
      <Section title="Struttura obbligatoria">
        <p className={styles.text}>
          Ogni strategia deve essere un oggetto che rispetta l&apos;interfaccia <code>Strategy</code> ed
          essere esportata con <code>export default</code>.
        </p>
        <div className={styles.codeBlock}>
          <CopyButton text={`const strategy: Strategy = {
  name: "Nome",          // stringa non vuota
  description: "...",   // stringa
  getBets(context: StrategyContext): Bet[] {
    // restituisci le puntate, o [] per saltare il giro
    return [];
  }
};
export default strategy;`} />
          <pre>{`const strategy: Strategy = {
  name: "Nome",          // stringa non vuota
  description: "...",   // stringa
  getBets(context: StrategyContext): Bet[] {
    // restituisci le puntate, o [] per saltare il giro
    return [];
  }
};
export default strategy;`}</pre>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section title="StrategyContext — cosa ricevi">
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Campo</th>
              <th>Tipo</th>
              <th>Descrizione</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>bankroll</code></td>
              <td><span className={styles.type}>number</span></td>
              <td>Bankroll prima delle puntate di questo giro</td>
            </tr>
            <tr>
              <td><code>previousBankroll</code></td>
              <td><span className={styles.type}>number | null</span></td>
              <td>Bankroll dopo il giro precedente — <code>null</code> al primo giro. La differenza <code>bankroll - previousBankroll</code> dà il profitto netto dell&apos;ultimo spin</td>
            </tr>
            <tr>
              <td><code>initialBankroll</code></td>
              <td><span className={styles.type}>number</span></td>
              <td>Bankroll di partenza (costante per tutta la sessione)</td>
            </tr>
            <tr>
              <td><code>history</code></td>
              <td><span className={styles.type}>SpinResult[]</span></td>
              <td>Tutti i giri precedenti — <code>history[0]</code> = giro più recente, <code>history[1]</code> = penultimo, ecc.</td>
            </tr>
            <tr>
              <td><code>sessionBets</code></td>
              <td><span className={styles.type}>SpinBets[]</span></td>
              <td>Puntate ed esito per ogni giro precedente, allineati a <code>history</code>. <code>sessionBets[0]</code> = giro più recente, <code>sessionBets[1]</code> = penultimo, ecc.</td>
            </tr>
          </tbody>
        </table>

        <p className={styles.subTitle}>SpinBets — campi disponibili in <code>sessionBets[i]</code></p>
        <table className={styles.table}>
          <thead>
            <tr><th>Campo</th><th>Tipo</th><th>Note</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>bets</code></td>
              <td><span className={styles.type}>Bet[]</span></td>
              <td>Puntate piazzate in quel giro</td>
            </tr>
            <tr>
              <td><code>won</code></td>
              <td><span className={styles.type}>boolean</span></td>
              <td><code>true</code> se il profitto netto totale del giro è &gt; 0. Con puntate multiple riflette il risultato complessivo</td>
            </tr>
          </tbody>
        </table>

        <p className={styles.subTitle}>SpinResult — campi disponibili in <code>history[i]</code></p>
        <table className={styles.table}>
          <thead>
            <tr><th>Campo</th><th>Tipo</th><th>Note</th></tr>
          </thead>
          <tbody>
            <tr><td><code>number</code></td><td><span className={styles.type}>0–36</span></td><td>Numero uscito</td></tr>
            <tr><td><code>color</code></td><td><span className={styles.type}>'red'|'black'|'green'</span></td><td>'green' solo per 0</td></tr>
            <tr><td><code>isOdd</code></td><td><span className={styles.type}>boolean</span></td><td>false anche per 0</td></tr>
            <tr><td><code>dozen</code></td><td><span className={styles.type}>1|2|3|null</span></td><td>null se 0</td></tr>
            <tr><td><code>column</code></td><td><span className={styles.type}>1|2|3|null</span></td><td>null se 0</td></tr>
          </tbody>
        </table>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section title="Bet — come costruire una puntata">
        <p className={styles.text}>
          <code>getBets()</code> deve restituire un array di oggetti <code>Bet</code>.
          Ogni <code>Bet</code> ha due campi obbligatori:
        </p>
        <table className={styles.table}>
          <thead>
            <tr><th>Campo</th><th>Tipo</th><th>Descrizione</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>type</code></td>
              <td><span className={styles.type}>BetType</span></td>
              <td>Oggetto con almeno il campo <code>kind</code> — vedi tabella sotto</td>
            </tr>
            <tr>
              <td><code>amount</code></td>
              <td><span className={styles.type}>number</span></td>
              <td>Importo della puntata in unità di bankroll. Deve essere <strong>&gt; 0</strong>. La somma di tutti gli <code>amount</code> non può superare <code>bankroll</code></td>
            </tr>
          </tbody>
        </table>

        <p className={styles.subTitle}>Esempi di costruzione</p>
        <div className={styles.codeBlock}>
          <CopyButton text={`// Puntata su colore (nessun parametro extra)
{ type: { kind: 'red' }, amount: 10 }
{ type: { kind: 'black' }, amount: 10 }

// Puntata su numero singolo (parametro: number 0-36)
{ type: { kind: 'straight', number: 17 }, amount: 5 }
{ type: { kind: 'straight', number: 0 }, amount: 2 }  // zero

// Puntata su dozzina (parametro: group 1|2|3)
{ type: { kind: 'dozen', group: 1 }, amount: 20 }  // 1-12
{ type: { kind: 'dozen', group: 2 }, amount: 20 }  // 13-24
{ type: { kind: 'dozen', group: 3 }, amount: 20 }  // 25-36

// Puntata su colonna (parametro: group 1|2|3)
{ type: { kind: 'column', group: 2 }, amount: 15 }

// Puntate multiple nello stesso giro
return [
  { type: { kind: 'red' }, amount: 10 },
  { type: { kind: 'dozen', group: 1 }, amount: 5 },
];`} />
          <pre>{`// Puntata su colore (nessun parametro extra)
{ type: { kind: 'red' }, amount: 10 }
{ type: { kind: 'black' }, amount: 10 }

// Puntata su numero singolo (parametro: number 0-36)
{ type: { kind: 'straight', number: 17 }, amount: 5 }
{ type: { kind: 'straight', number: 0 }, amount: 2 }  // zero

// Puntata su dozzina (parametro: group 1|2|3)
{ type: { kind: 'dozen', group: 1 }, amount: 20 }  // 1-12
{ type: { kind: 'dozen', group: 2 }, amount: 20 }  // 13-24
{ type: { kind: 'dozen', group: 3 }, amount: 20 }  // 25-36

// Puntata su colonna (parametro: group 1|2|3)
{ type: { kind: 'column', group: 2 }, amount: 15 }

// Puntate multiple nello stesso giro
return [
  { type: { kind: 'red' }, amount: 10 },
  { type: { kind: 'dozen', group: 1 }, amount: 5 },
];`}</pre>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section title="Tipi di puntata e payout">
        <table className={styles.table}>
          <thead>
            <tr><th>kind</th><th>Parametri extra</th><th>Payout</th><th>Vince quando</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>'straight'</code></td>
              <td><code>number: 0–36</code></td>
              <td><span className={styles.payout}>35 : 1</span></td>
              <td>Numero esatto</td>
            </tr>
            <tr>
              <td><code>'red'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>Numero rosso</td>
            </tr>
            <tr>
              <td><code>'black'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>Numero nero</td>
            </tr>
            <tr>
              <td><code>'odd'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>Numero dispari (non 0)</td>
            </tr>
            <tr>
              <td><code>'even'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>Numero pari (non 0)</td>
            </tr>
            <tr>
              <td><code>'low'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>1 – 18</td>
            </tr>
            <tr>
              <td><code>'high'</code></td>
              <td>—</td>
              <td><span className={styles.payout}>1 : 1</span></td>
              <td>19 – 36</td>
            </tr>
            <tr>
              <td><code>'dozen'</code></td>
              <td><code>group: 1|2|3</code></td>
              <td><span className={styles.payout}>2 : 1</span></td>
              <td>1ª (1–12) / 2ª (13–24) / 3ª (25–36)</td>
            </tr>
            <tr>
              <td><code>'column'</code></td>
              <td><code>group: 1|2|3</code></td>
              <td><span className={styles.payout}>2 : 1</span></td>
              <td>Colonna 1 / 2 / 3 del tavolo</td>
            </tr>
          </tbody>
        </table>

        <p className={styles.hint}>
          Il <strong>payout netto</strong> è sempre <code>amount × payout</code> in caso di vincita,
          e <code>−amount</code> in caso di perdita. Lo zero (verde) fa perdere tutte le puntate
          tranne <code>'straight': 0</code>.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section title="Regole del sandbox">
        <ul className={styles.ruleList}>
          <li><span className={styles.ok}>✓</span> Puoi usare variabili locali, loop, condizioni, funzioni</li>
          <li><span className={styles.ok}>✓</span> Puoi dichiarare costanti fuori da <code>getBets()</code></li>
          <li><span className={styles.ok}>✓</span> Puoi usare <code>Math</code>, <code>Array</code>, <code>Object</code> e le API JS standard</li>
          <li><span className={styles.warn}>✗</span> <code>window</code>, <code>document</code>, <code>fetch</code>, <code>localStorage</code> non sono disponibili</li>
          <li><span className={styles.warn}>✗</span> Le puntate la cui somma supera <code>bankroll</code> vengono rifiutate (giro saltato)</li>
          <li><span className={styles.warn}>✗</span> <code>amount</code> deve essere &gt; 0</li>
          <li><span className={styles.info}>i</span> Se <code>getBets()</code> lancia un&apos;eccezione, il giro viene saltato senza interrompere la simulazione</li>
          <li><span className={styles.info}>i</span> Restituire <code>[]</code> salta volontariamente il giro</li>
        </ul>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section title="Esempi pronti all'uso">
        <div className={styles.snippetGrid}>
          {SNIPPETS.map((s) => (
            <div key={s.title} className={styles.snippetCard}>
              <div className={styles.snippetHeader}>
                <div>
                  <span className={styles.snippetTitle}>{s.title}</span>
                  <span className={styles.snippetDesc}>{s.description}</span>
                </div>
                <div className={styles.snippetActions}>
                  <CopyButton text={s.code} />
                  {onInsertSnippet && (
                    <button
                      className={styles.insertBtn}
                      onClick={() => onInsertSnippet(s.code)}
                      title="Carica nell'editor"
                    >
                      Carica
                    </button>
                  )}
                </div>
              </div>
              <pre className={styles.snippetCode}>{s.code}</pre>
            </div>
          ))}
        </div>
      </Section>

    </div>
  );
}
