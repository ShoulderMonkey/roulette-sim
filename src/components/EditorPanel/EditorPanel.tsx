// src/components/EditorPanel/EditorPanel.tsx
// MODIFIED 2026-04-24: added tab switcher Editor/Docs and StrategyDocs panel
import { useRef, useCallback, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { EditorControls } from './EditorControls';
import { StrategyDocs } from './StrategyDocs';
import type { CompileError } from '../../engine/strategyRunner';
import styles from './EditorPanel.module.css';

// Definizioni di tipo Strategy da iniettare nell'editor per l'autocompletamento
const STRATEGY_TYPE_DEFINITIONS = `
declare type BetType =
  | { kind: 'straight'; number: number }
  | { kind: 'red' }
  | { kind: 'black' }
  | { kind: 'odd' }
  | { kind: 'even' }
  | { kind: 'low' }
  | { kind: 'high' }
  | { kind: 'dozen'; group: 1 | 2 | 3 }
  | { kind: 'column'; group: 1 | 2 | 3 };

declare interface Bet {
  type: BetType;
  amount: number;
}

declare interface SpinResult {
  number: number;
  color: 'red' | 'black' | 'green';
  isOdd: boolean;
  dozen: 1 | 2 | 3 | null;
  column: 1 | 2 | 3 | null;
}

declare interface SpinBets {
  bets: Bet[];
  won: boolean;
}

declare interface StrategyContext {
  bankroll: number;
  initialBankroll: number;
  previousBankroll: number | null;
  history: SpinResult[];
  sessionBets: SpinBets[];
}

declare interface Strategy {
  name: string;
  description: string;
  getBets(context: StrategyContext): Bet[];
}
`;

interface EditorPanelProps {
  code: string;
  onCodeChange: (code: string) => void;
  onRun: () => void;
  onSave: () => void;
  onReset: () => void;
  isCompiling: boolean;
  compileError: CompileError | null;
}

export function EditorPanel({
  code,
  onCodeChange,
  onRun,
  onSave,
  onReset,
  isCompiling,
  compileError,
}: EditorPanelProps) {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'docs'>('editor');

  const handleMount: OnMount = useCallback((editor, monacoInstance) => {
    editorRef.current = editor;

    // Inietta le definizioni di tipo nell'editor per l'autocompletamento
    monacoInstance.languages.typescript.typescriptDefaults.addExtraLib(
      STRATEGY_TYPE_DEFINITIONS,
      'ts:roulette-strategy-types.d.ts'
    );

    // Disabilita alcune regole di diagnostica che interferirebbero con il codice standalone
    monacoInstance.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });

    // Opzioni del compilatore TypeScript
    monacoInstance.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monacoInstance.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true,
      moduleResolution: monacoInstance.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monacoInstance.languages.typescript.ModuleKind.CommonJS,
      strict: false,
    });
  }, []);

  function handleInsertSnippet(snippetCode: string) {
    onCodeChange(snippetCode);
    setActiveTab('editor');
    // Porta il focus sull'editor dopo l'inserimento
    setTimeout(() => editorRef.current?.focus(), 50);
  }

  return (
    <div className={styles.container}>
      {/* Tab bar + controls */}
      <div className={styles.topBar}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'editor' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('editor')}
          >
            Editor
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'docs' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('docs')}
          >
            Documentazione
          </button>
        </div>
        {activeTab === 'editor' && (
          <EditorControls
            onRun={onRun}
            onSave={onSave}
            onReset={onReset}
            isCompiling={isCompiling}
            hasError={compileError !== null}
          />
        )}
      </div>

      {/* Monaco — sempre montato, nascosto quando non attivo */}
      <div className={`${styles.editorWrapper} ${activeTab !== 'editor' ? styles.hidden : ''}`}>
        <Editor
          height="100%"
          defaultLanguage="typescript"
          value={code}
          onChange={(val) => onCodeChange(val ?? '')}
          onMount={handleMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 8 },
          }}
        />
      </div>

      {/* Documentazione */}
      {activeTab === 'docs' && (
        <div className={styles.docsWrapper}>
          <StrategyDocs onInsertSnippet={handleInsertSnippet} />
        </div>
      )}

      {compileError && activeTab === 'editor' && (
        <div className={styles.errorBanner}>
          <span className={styles.errorType}>[{compileError.type}]</span>
          <span className={styles.errorMessage}>{compileError.message}</span>
          {compileError.line && (
            <span className={styles.errorLine}>Linea {compileError.line}</span>
          )}
        </div>
      )}
    </div>
  );
}
