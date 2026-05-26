const STORAGE_KEY = 'paper_reader_search_history';
const MAX_ITEMS = 20;

export interface HistoryItem {
  query: string;
  timestamp: number;
}

export function getHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addHistory(query: string): HistoryItem[] {
  const history = getHistory().filter(h => h.query !== query);
  history.unshift({ query, timestamp: Date.now() });
  const trimmed = history.slice(0, MAX_ITEMS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  return trimmed;
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function removeHistoryItem(query: string): HistoryItem[] {
  const history = getHistory().filter(h => h.query !== query);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return history;
}
