// src/components/EditorPanel/EditorControls.tsx
import { Save, Play, RotateCcw } from 'lucide-react';
import styles from './EditorControls.module.css';

interface EditorControlsProps {
  onSave: () => void;
  onRun: () => void;
  onReset: () => void;
  isCompiling: boolean;
  hasError: boolean;
}

export function EditorControls({ onSave, onRun, onReset, isCompiling, hasError }: EditorControlsProps) {
  return (
    <div className={styles.container}>
      <button className={`${styles.btn} ${styles.primary}`} onClick={onRun} disabled={isCompiling}>
        <Play size={14} />
        <span>{isCompiling ? 'Compilando...' : 'Esegui'}</span>
      </button>
      <button className={styles.btn} onClick={onSave} disabled={isCompiling || hasError}>
        <Save size={14} />
        <span>Salva</span>
      </button>
      <button className={`${styles.btn} ${styles.ghost}`} onClick={onReset}>
        <RotateCcw size={14} />
        <span>Reset</span>
      </button>
    </div>
  );
}
