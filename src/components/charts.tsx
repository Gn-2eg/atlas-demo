export function Bars({ data, height = 140, suffix = '%' }: { data: { label: string; value: number }[]; height?: number; suffix?: string }) {
  const max = Math.max(100, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }} dir="ltr">
      {data.map((d) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[10px] font-bold text-ink/60">{d.value}{suffix}</span>
          <div className="w-full rounded-t-md bg-gold/25 transition-colors group-hover:bg-gold/45" style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }} />
          <span className="w-full truncate text-center text-[9.5px] text-muted" title={d.label}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({ value, size = 108, label, tone = 'ok' }: { value: number; size?: number; label?: string; tone?: 'ok' | 'gold' }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--c-sand))" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone === 'ok' ? 'rgb(var(--c-ok))' : 'rgb(var(--c-gold))'} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
      </svg>
      <div className="absolute text-center">
        <p className="font-display text-xl text-ink">{Math.round(pct)}%</p>
        {label && <p className="text-[10px] text-muted">{label}</p>}
      </div>
    </div>
  );
}

export function Sparkline({ points, className = 'h-16 w-full' }: { points: number[]; className?: string }) {
  if (!points.length) return null;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const step = 100 / Math.max(1, points.length - 1);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(2)},${(100 - ((p - min) / Math.max(1, max - min)) * 100).toFixed(2)}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d={`${path} L100,100 L0,100 Z`} fill="rgb(var(--c-gold))" fillOpacity="0.12" />
      <path d={path} fill="none" stroke="rgb(var(--c-gold))" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function HBar({ label, value, max = 100, hint }: { label: string; value: number; max?: number; hint?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
        <span className="truncate text-ink/75">{label}</span>
        <span className="shrink-0 font-semibold text-ink/60">{hint ?? `${value}%`}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand">
        <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}
