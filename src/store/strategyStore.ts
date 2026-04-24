// src/store/strategyStore.ts
// DECISION: tutta la gestione localStorage è centralizzata qui.
// Nessun altro modulo deve accedere direttamente a localStorage.

const STORAGE_KEY = 'roulette_strategies';

export interface SavedStrategy {
  id: string;
  name: string;
  description: string;
  code: string;
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

function generateId(): string {
  // DECISION: UUID v4 senza dipendenze esterne, usando crypto.randomUUID se disponibile
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback manuale
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadStrategies(): SavedStrategy[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedStrategy[];
  } catch {
    return [];
  }
}

function persistStrategies(strategies: SavedStrategy[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(strategies));
}

export function saveStrategy(strategy: Omit<SavedStrategy, 'id' | 'createdAt' | 'updatedAt'>): SavedStrategy {
  const strategies = loadStrategies();
  const now = new Date().toISOString();
  const newStrategy: SavedStrategy = {
    ...strategy,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  strategies.push(newStrategy);
  persistStrategies(strategies);
  return newStrategy;
}

export function deleteStrategy(id: string): void {
  const strategies = loadStrategies().filter((s) => s.id !== id);
  persistStrategies(strategies);
}

export function updateStrategy(id: string, updates: Partial<Omit<SavedStrategy, 'id' | 'createdAt'>>): void {
  const strategies = loadStrategies().map((s) => {
    if (s.id !== id) return s;
    return { ...s, ...updates, updatedAt: new Date().toISOString() };
  });
  persistStrategies(strategies);
}

export function getStrategy(id: string): SavedStrategy | undefined {
  return loadStrategies().find((s) => s.id === id);
}
