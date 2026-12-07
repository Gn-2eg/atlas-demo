import { storage } from './storage';
import { useSyncExternalStore } from 'react';
import { getDB, mutate, subscribe as subscribeDB } from './db';

const SESSION_KEY = 'atlas.session.v1';
let current: string | null = read();
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return storage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}
function emit() {
  listeners.forEach((fn) => fn());
}
export function getCurrentUserId(): string | null {
  return current;
}
export function signIn(userId: string) {
  current = userId;
  try {
    storage.setItem(SESSION_KEY, userId);
  } catch {
    /* ignore */
  }
  emit();
}
export function signOut() {
  current = null;
  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  emit();
}
export function useCurrentUserId(): string | null {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => null,
  );
}
export function useCurrentUser() {
  const id = useCurrentUserId();
  const db = useSyncExternalStore(subscribeDB, getDB, getDB);
  return db.users.find((u) => u.id === id) ?? null;
}
export function login(identifier: string, password: string): { ok: boolean; error?: string; userId?: string } {
  const db = getDB();
  const id = identifier.trim();
  const user = db.users.find((u) => (u.phone === id || u.name === id) && u.password === password);
  if (!user) return { ok: false, error: 'رقم الهاتف أو كلمة المرور غير صحيحة.' };
  if (!user.active) return { ok: false, error: 'هذا الحساب موقوف. تواصل مع الدعم.' };
  mutate((d) => {
    d.activity.unshift({
      id: `a-${Date.now()}`, at: new Date().toISOString(), actorId: user.id, actorName: user.name,
      action: 'سجّل الدخول', detail: 'تسجيل دخول تجريبي', kind: 'auth',
    });
    d.sessions = d.sessions.map((s) => ({ ...s, current: false }));
    d.sessions.unshift({ id: `ses-${Date.now()}`, userId: user.id, device: 'هذا المتصفح', where: 'الموقع الحالي', at: new Date().toISOString(), current: true });
  });
  signIn(user.id);
  return { ok: true, userId: user.id };
}
export const homeFor = (role?: string) =>
  role === 'teacher' || role === 'assistant' ? '/teacher' : role === 'parent' ? '/parent' : '/app';
