// Storage that survives hostile environments: file:// pages and private modes can
// throw on localStorage access. Fall back to memory so the demo still runs.
const mem = new Map<string, string>();
let live = true;
try {
  const probe = '__atlas_probe__';
  localStorage.setItem(probe, '1');
  localStorage.removeItem(probe);
} catch {
  live = false;
}

export const storage = {
  getItem(key: string): string | null {
    if (live) {
      try { return localStorage.getItem(key); } catch { live = false; }
    }
    return mem.has(key) ? (mem.get(key) as string) : null;
  },
  setItem(key: string, value: string): void {
    if (live) {
      try { localStorage.setItem(key, value); return; } catch { live = false; }
    }
    mem.set(key, value);
  },
  removeItem(key: string): void {
    if (live) {
      try { localStorage.removeItem(key); return; } catch { live = false; }
    }
    mem.delete(key);
  },
};
