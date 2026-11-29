import { useEffect, useState } from 'preact/hooks';
import { AppData, dateKey, emptyData, importJson } from './logic';

const KEY = 'exp.data.v1';
type Listener = () => void;

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return importJson(raw);
  } catch {
    // Corrupt storage: keep a copy so nothing is silently lost, then start fresh.
    const raw = localStorage.getItem(KEY);
    if (raw) localStorage.setItem(`${KEY}.corrupt.${Date.now()}`, raw);
  }
  return emptyData();
}

let data: AppData = load();
const listeners = new Set<Listener>();

export function getData(): AppData {
  return data;
}

export function setData(next: AppData) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    alert('Could not save. Your device storage may be full.');
  }
  listeners.forEach((l) => l());
}

export function update(fn: (d: AppData) => AppData) {
  setData(fn(data));
}

export function useData(): AppData {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return data;
}

/** Today's date key, refreshed when the app returns to the foreground or the clock passes midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    const check = () => setToday(dateKey(new Date()));
    const id = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return today;
}

// Ask the browser not to evict our storage (best effort).
navigator.storage?.persist?.().catch(() => {});
