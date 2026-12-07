import {
  createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import Icon, { type IconName } from './Icon';

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const btn = (variant: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' = 'primary', size: 'sm' | 'md' | 'lg' = 'md', extra = '') =>
  cn(variant === 'primary' ? 'btn-primary' : variant === 'gold' ? 'btn-gold' : variant === 'outline' ? 'btn-outline' : variant === 'danger' ? 'btn-danger' : 'btn-ghost',
    size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', extra);

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg' }) {
  return <button type={rest.type ?? 'button'} className={btn(variant, size, className)} {...rest}>{children}</button>;
}

export function SectionHead({ eyebrow, title, desc, action, center }: { eyebrow?: string; title: string; desc?: string; action?: ReactNode; center?: boolean }) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', center && 'flex-col items-center text-center')}>
      <div className={cn('max-w-2xl', center && 'mx-auto')}>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="display text-2xl text-ink sm:text-[28px]">{title}</h2>
        {desc && <p className="mt-2 text-[15px] leading-7 text-ink/65">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Progress({ value, tone = 'gold', className }: { value: number; tone?: 'gold' | 'ok' | 'navy'; className?: string }) {
  const bg = tone === 'ok' ? 'bg-ok' : tone === 'navy' ? 'bg-navy dark:bg-gold' : 'bg-gold';
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-sand', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-soft', bg)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, hint, icon, tone = 'default' }: { label: string; value: ReactNode; hint?: string; icon?: IconName; tone?: 'default' | 'gold' | 'ok' | 'warn' }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold text-ink/55">{label}</p>
          <p className={cn('mt-1 font-display text-2xl', tone === 'gold' ? 'text-gold-deep' : tone === 'ok' ? 'text-ok' : tone === 'warn' ? 'text-warn' : 'text-ink')}>{value}</p>
          {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
        </div>
        {icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sand text-ink/60"><Icon name={icon} className="h-4.5 w-4.5" /></span>}
      </div>
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'gold' | 'ok' | 'warn' | 'danger' | 'navy' }) {
  const map = {
    neutral: 'bg-sand text-ink/70', gold: 'bg-gold/10 text-gold-deep', ok: 'bg-ok/10 text-ok',
    warn: 'bg-warn/10 text-warn', danger: 'bg-danger/10 text-danger', navy: 'bg-navy text-white dark:bg-navy-soft',
  } as const;
  return <span className={cn('badge', map[tone])}>{children}</span>;
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
      {error && <p className="mt-1 text-[11px] font-semibold text-danger">{error}</p>}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('input', className)} {...rest} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn('input', className)} {...rest}>{children}</select>;
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input min-h-24 resize-y', className)} {...rest} />;
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-sm">
      <button
        id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-gold' : 'bg-line')}
      >
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'start-0.5' : 'start-[22px]')} />
      </button>
      {label && <span className="text-ink/75">{label}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  const w = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-deep/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 cursor-default" aria-label="إغلاق" onClick={onClose} tabIndex={-1} />
      <div className={cn('relative w-full rounded-t-xl2 border border-line bg-surface shadow-xl sm:rounded-xl2', w, 'max-h-[92vh] overflow-y-auto')}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface/95 px-5 py-3.5 backdrop-blur">
          <h3 className="font-display text-lg text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-sand hover:text-ink" aria-label="إغلاق"><Icon name="close" className="h-4.5 w-4.5" /></button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-line bg-surface/95 px-5 py-3 backdrop-blur">{footer}</div>}
      </div>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-line pb-px">
      {tabs.map((t) => (
        <button
          key={t.id} onClick={() => onChange(t.id)}
          className={cn('relative shrink-0 rounded-t-lg px-3.5 py-2.5 text-[13px] font-semibold transition-colors',
            active === t.id ? 'text-ink' : 'text-ink/55 hover:text-ink')}
        >
          {t.label}
          {typeof t.count === 'number' && <span className="ms-1.5 rounded bg-sand px-1.5 py-0.5 text-[10px] text-ink/60">{t.count}</span>}
          {active === t.id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-gold" />}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'info', title, desc, action }: { icon?: IconName; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink/50"><Icon name={icon} className="h-6 w-6" /></span>
      <p className="font-display text-lg text-ink">{title}</p>
      {desc && <p className="max-w-md text-[13px] leading-6 text-ink/60">{desc}</p>}
      {action}
    </div>
  );
}

export function Accordion({ items }: { items: { id: string; q: string; a: string }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl2 border border-line bg-surface">
      {items.map((it) => (
        <div key={it.id}>
          <button className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-start text-[14px] font-semibold text-ink hover:bg-sand/40" onClick={() => setOpen(open === it.id ? null : it.id)} aria-expanded={open === it.id}>
            {it.q}
            <Icon name="chevron" className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open === it.id && 'rotate-180')} />
          </button>
          {open === it.id && <p className="px-4 pb-4 text-[13px] leading-7 text-ink/70">{it.a}</p>}
        </div>
      ))}
    </div>
  );
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { el.classList.add('is-in'); io.unobserve(el); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cn('reveal', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/* ---------------- toasts ---------------- */
type Toast = { id: number; text: string; tone: 'ok' | 'err' | 'info' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, text, tone }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 4200);
  }, []);
  const value = useMemo(() => push, [push]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div key={t.id} className={cn('pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] font-semibold shadow-lg',
            t.tone === 'ok' ? 'border-ok/30 bg-ok text-white' : t.tone === 'err' ? 'border-danger/30 bg-danger text-white' : 'border-line bg-surface text-ink')}>
            <Icon name={t.tone === 'err' ? 'warning' : 'check'} className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Confirm({ open, title, desc, onCancel, onConfirm, confirmLabel = 'تأكيد الحذف', danger = true }: {
  open: boolean; title: string; desc?: string; onCancel: () => void; onConfirm: () => void; confirmLabel?: string; danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm"
      footer={<><Button variant="ghost" onClick={onCancel}>إلغاء</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-[13px] leading-7 text-ink/70">{desc ?? 'هذا الإجراء لا يمكن التراجع عنه.'}</p>
    </Modal>
  );
}
