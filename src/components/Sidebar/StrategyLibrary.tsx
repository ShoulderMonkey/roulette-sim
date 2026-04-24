// src/components/Sidebar/StrategyLibrary.tsx
import { useState } from 'react';
import { Trash2, Copy, Edit3, Check, X } from 'lucide-react';
import type { SavedStrategy } from '../../store/strategyStore';
import styles from './StrategyLibrary.module.css';

interface StrategyLibraryProps {
  strategies: SavedStrategy[];
  activeId: string | null;
  onLoad: (strategy: SavedStrategy) => void;
  onDelete: (id: string) => void;
  onDuplicate: (strategy: SavedStrategy) => void;
  onRename: (id: string, name: string) => void;
}

export function StrategyLibrary({
  strategies,
  activeId,
  onLoad,
  onDelete,
  onDuplicate,
  onRename,
}: StrategyLibraryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  function startRename(strategy: SavedStrategy) {
    setEditingId(strategy.id);
    setEditingName(strategy.name);
  }

  function confirmRename(id: string) {
    if (editingName.trim()) {
      onRename(id, editingName.trim());
    }
    setEditingId(null);
  }

  function cancelRename() {
    setEditingId(null);
  }

  function handleDelete(strategy: SavedStrategy) {
    if (window.confirm(`Eliminare la strategia "${strategy.name}"?`)) {
      onDelete(strategy.id);
    }
  }

  if (strategies.length === 0) {
    return (
      <div className={styles.empty}>
        Nessuna strategia salvata. Salva la tua prima strategia dall'editor.
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {strategies.map((s) => (
        <li
          key={s.id}
          className={`${styles.item} ${s.id === activeId ? styles.active : ''}`}
        >
          {editingId === s.id ? (
            <div className={styles.renameRow}>
              <input
                className={styles.renameInput}
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmRename(s.id);
                  if (e.key === 'Escape') cancelRename();
                }}
                autoFocus
              />
              <button className={styles.iconBtn} onClick={() => confirmRename(s.id)} title="Conferma">
                <Check size={14} />
              </button>
              <button className={styles.iconBtn} onClick={cancelRename} title="Annulla">
                <X size={14} />
              </button>
            </div>
          ) : (
            <div className={styles.itemContent}>
              <button className={styles.nameBtn} onClick={() => onLoad(s)} title={s.description}>
                <span className={styles.name}>{s.name}</span>
              </button>
              <div className={styles.actions}>
                <button className={styles.iconBtn} onClick={() => startRename(s)} title="Rinomina">
                  <Edit3 size={13} />
                </button>
                <button className={styles.iconBtn} onClick={() => onDuplicate(s)} title="Duplica">
                  <Copy size={13} />
                </button>
                <button
                  className={`${styles.iconBtn} ${styles.deleteBtn}`}
                  onClick={() => handleDelete(s)}
                  title="Elimina"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
