import { GameStateData } from '../types/game';

const STORAGE_KEY = 'juragan-cupang-save-v1';

export function loadLocalSave(): GameStateData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameStateData;
    if (typeof parsed.coins !== 'number' || !Array.isArray(parsed.jars)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalSave(state: GameStateData): void {
  try {
    const payload: GameStateData = {
      ...state,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
