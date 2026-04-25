// src/components/Sidebar/Sidebar.tsx
import { BookOpen, Settings } from 'lucide-react';
import { StrategyLibrary } from './StrategyLibrary';
import { SimulationConfigPanel } from './SimulationConfigPanel';
import type { SavedStrategy } from '../../store/strategyStore';
import type { SimulationConfig } from '../../engine/rouletteEngine';
import styles from './Sidebar.module.css';

interface SidebarProps {
  strategies: SavedStrategy[];
  activeStrategyId: string | null;
  onLoadStrategy: (strategy: SavedStrategy) => void;
  onDeleteStrategy: (id: string) => void;
  onDuplicateStrategy: (strategy: SavedStrategy) => void;
  onRenameStrategy: (id: string, name: string) => void;
  onLoadPreset: (code: string) => void;
  config: SimulationConfig;
  onConfigChange: (config: SimulationConfig) => void;
}

export function Sidebar({
  strategies,
  activeStrategyId,
  onLoadStrategy,
  onDeleteStrategy,
  onDuplicateStrategy,
  onRenameStrategy,
  onLoadPreset,
  config,
  onConfigChange,
}: SidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <BookOpen size={14} />
          <span>Libreria Strategie</span>
        </div>
        <div className={styles.sectionBody}>
          <StrategyLibrary
            strategies={strategies}
            activeId={activeStrategyId}
            onLoad={onLoadStrategy}
            onDelete={onDeleteStrategy}
            onDuplicate={onDuplicateStrategy}
            onRename={onRenameStrategy}
            onLoadPreset={onLoadPreset}
          />
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Settings size={14} />
          <span>Configurazione</span>
        </div>
        <div className={styles.sectionBody}>
          <SimulationConfigPanel config={config} onConfigChange={onConfigChange} />
        </div>
      </div>
    </aside>
  );
}
