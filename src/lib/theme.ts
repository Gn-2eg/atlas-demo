import { storage } from './storage';
import { useSyncExternalStore } from 'react';

const KEY = 'atlas.theme';
let theme: 'light' | 'dark' = read();
const listeners = new Set<() => void>();
function read(): 'light' | 'dark' {
  try {
    const v = storage.getItem(KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch { /* ignore */ }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}
export function useTheme() {
  const value = useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => theme,
    () => 'light' as const,
  );
  const set = (next: 'light' | 'dark') => {
    theme = next;
    document.documentElement.classList.toggle('dark', next === 'dark');
    try { storage.setItem(KEY, next); } catch { /* ignore */ }
    listeners.forEach((fn) => fn());
  };
  return { theme: value, setTheme: set, toggle: () => set(value === 'dark' ? 'light' : 'dark') };
}
