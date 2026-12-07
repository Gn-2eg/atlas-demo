export const fmtMoney = (n: number) => `${new Intl.NumberFormat('ar-EG').format(Math.round(n))} ج.م`;
export const fmtNum = (n: number) => new Intl.NumberFormat('ar-EG').format(n);
export const fmtPercent = (n: number) => `${Math.round(n)}%`;
export const fmtDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};
export const fmtMinutes = (sec: number) => {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} دقيقة`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} ساعة و${r} دقيقة` : `${h} ساعة`;
};
const AR_DATE = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
const AR_DATETIME = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
export const fmtDate = (iso: string | null | undefined) => (iso ? AR_DATE.format(new Date(iso)) : '—');
export const fmtDateTime = (iso: string | null | undefined) => (iso ? AR_DATETIME.format(new Date(iso)) : '—');
export const fmtWeekday = (iso: string) => new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(new Date(iso));
export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'الآن';
  if (min < 60) return `قبل ${min} دقيقة`;
  const h = Math.round(min / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  const d = Math.round(h / 24);
  if (d < 30) return `قبل ${d} يوم`;
  return fmtDate(iso);
}
export const fmtCountdown = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
export const plural = (n: number, one: string, few: string, many: string) =>
  n === 1 ? one : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
