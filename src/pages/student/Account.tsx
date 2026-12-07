import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getDB, resetDemo, subscribe } from '@/lib/db';
import { useCurrentUser, signOut } from '@/lib/auth';
import { activateCode, createTicket, markNotificationsRead, purchase, replyTicket, revokeSession, updateProfile, type PurchaseItem } from '@/lib/actions';
import { subsOf, visibleNotifications, walletBalance, gradeName, lecturePrice } from '@/lib/selectors';
import { fmtDate, fmtDateTime, fmtMoney, timeAgo } from '@/lib/format';
import { CoverArt } from '@/components/art';
import Icon from '@/components/Icon';
import { Badge, Button, EmptyState, Field, Input, Modal, Tabs, Textarea, cn, useToast } from '@/components/ui';
import type { PayMethod } from '@/data/types';

const METHODS: { id: PayMethod; label: string; note: string; ready: boolean }[] = [
  { id: 'wallet', label: 'محفظة المنصة', note: 'خصم فوري من رصيدك', ready: true },
  { id: 'center-code', label: 'كود السنتر', note: 'كود يصدره المدرس لطلاب السنتر', ready: true },
  { id: 'fawry', label: 'فوري', note: 'محاكاة — لا يتم تحصيل', ready: false },
  { id: 'vodafone', label: 'فودافون كاش', note: 'محاكاة — لا يتم تحصيل', ready: false },
  { id: 'instapay', label: 'إنستاباي', note: 'محاكاة — لا يتم تحصيل', ready: false },
  { id: 'card', label: 'فيزا / ماستركارد', note: 'محاكاة — لا تُطلب بيانات بطاقة', ready: false },
];

const PLANS: { kind: 'monthly' | 'term' | 'year'; title: string; price: number; days: number; note: string; best?: boolean }[] = [
  { kind: 'monthly', title: 'اشتراك شهري', price: 200, days: 30, note: 'كل الكورسات المتاحة لصفك لمدة شهر' },
  { kind: 'term', title: 'اشتراك الترم', price: 600, days: 120, note: 'كل كورسات الترم الحالي', best: true },
  { kind: 'year', title: 'اشتراك السنة', price: 1500, days: 365, note: 'كل الكورسات والمراجعات للسنة الدراسية' },
];

function CheckoutModal({ open, onClose, items, title }: { open: boolean; onClose: () => void; items: PurchaseItem[]; title: string }) {
  const toast = useToast();
  const db = useSyncExternalStore(subscribe, getDB);
  const [method, setMethod] = useState<PayMethod>('wallet');
  const [coupon, setCoupon] = useState('');
  const [code, setCode] = useState('');
  const [done, setDone] = useState<{ receiptNo?: string; total?: number } | null>(null);
  const me = useCurrentUser();
  const balance = walletBalance(db, me?.id);
  const subtotal = items.reduce((a, b) => a + b.amount, 0);

  const confirm = () => {
    if (!me) return;
    const res = purchase({ userId: me.id, items, method, couponCode: coupon || undefined, codeValue: code || undefined });
    if (!res.ok) { toast(res.message, 'err'); return; }
    setDone({ receiptNo: res.receiptNo, total: res.total });
    toast('تم الدفع التجريبي وتفعيل المحتوى');
  };

  return (
    <Modal open={open} onClose={() => { setDone(null); onClose(); }} title={done ? 'تم الشراء' : title}
      footer={done ? <><Button variant="ghost" onClick={() => { setDone(null); onClose(); }}>إغلاق</Button><Link to="/app/wallet" className="btn-primary">الإيصالات</Link></>
        : <><Button variant="ghost" onClick={onClose}>إلغاء</Button><Button variant="gold" onClick={confirm}>تأكيد الدفع التجريبي</Button></>}>
      {done ? (
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-ok/15 text-ok"><Icon name="check" className="h-6 w-6" /></span>
          <p className="mt-3 font-display text-lg text-ink">تم تفعيل المحتوى</p>
          <p className="mt-1 text-[12.5px] text-ink/60">الإيصال: {done.receiptNo} — المبلغ {fmtMoney(done.total ?? 0)}</p>
          <p className="mt-2 text-[11px] text-muted">هذا دفع تجريبي محاكى ولم يُحصَّل أي مبلغ حقيقي.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-sand/40 p-3">
            {items.map((i) => (
              <div key={i.label} className="flex items-center justify-between gap-2 text-[12.5px]">
                <span className="text-ink/75">{i.label}</span><span className="font-semibold text-ink">{fmtMoney(i.amount)}</span>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[13px] font-bold">
              <span>الإجمالي قبل الخصم</span><span>{fmtMoney(subtotal)}</span>
            </div>
          </div>

          <div>
            <p className="label">طريقة الدفع</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button key={m.id} onClick={() => setMethod(m.id)}
                  className={cn('rounded-xl border px-3 py-2 text-start transition-colors', method === m.id ? 'border-gold bg-gold/5' : 'border-line hover:border-gold/40')}>
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">{m.label}{!m.ready && <Badge tone="warn">محاكاة</Badge>}</p>
                  <p className="text-[10.5px] text-muted">{m.note}</p>
                </button>
              ))}
            </div>
            {method === 'wallet' && <p className="mt-2 text-[11.5px] text-ink/60">رصيد المحفظة: <strong>{fmtMoney(balance)}</strong></p>}
            {method === 'center-code' && <div className="mt-2"><Field label="كود السنتر"><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: CENTER-SEC3-01" /></Field></div>}
          </div>

          <Field label="كوبون خصم (اختياري)" hint="جرّب ATLAS10 أو FIRST50">
            <Input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="كود الكوبون" />
          </Field>
          <p className="rounded-lg bg-warn/10 px-3 py-2 text-[11px] leading-5 text-warn">
            لا تُدخل بيانات بطاقة حقيقية. كل الدفع هنا محاكاة كاملة داخل النسخة التجريبية.
          </p>
        </div>
      )}
    </Modal>
  );
}

export function StorePage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [params] = useSearchParams();
  const toast = useToast();
  const [checkout, setCheckout] = useState<{ open: boolean; items: PurchaseItem[]; title: string }>({ open: false, items: [], title: '' });
  const [codeInput, setCodeInput] = useState('');
  const [tab, setTab] = useState('courses');
  const mine = new Set(subsOf(db, user?.id).filter((s) => s.kind === 'course').map((s) => s.targetId));

  useEffect(() => {
    const item = params.get('item');
    if (item?.startsWith('lecture:')) {
      const l = db.lectures.find((x) => x.id === item.slice(8));
      const c = l ? db.courses.find((x) => x.id === l.courseId) : undefined;
      if (l && c) setCheckout({ open: true, title: `شراء محاضرة: ${l.title}`, items: [{ kind: 'lecture', targetId: l.id, label: `محاضرة: ${l.title}`, amount: lecturePrice(db, l) }] });
      return;
    }
    if (item?.startsWith('course:')) {
      const c = db.courses.find((x) => x.id === item.slice(7));
      if (c) setCheckout({ open: true, title: `شراء: ${c.title}`, items: [{ kind: 'course', targetId: c.id, label: c.title, amount: c.price }] });
    }
  }, [params, db.courses]);

  const buyCourse = (id: string) => {
    const c = db.courses.find((x) => x.id === id)!;
    setCheckout({ open: true, title: `شراء: ${c.title}`, items: [{ kind: 'course', targetId: c.id, label: c.title, amount: c.price }] });
  };
  const buyPlan = (kind: 'monthly' | 'term' | 'year') => {
    const p = PLANS.find((x) => x.kind === kind)!;
    setCheckout({ open: true, title: p.title, items: [{ kind, targetId: null, label: p.title, amount: p.price, days: p.days }] });
  };
  const topUp = (amount: number) => {
    setCheckout({ open: true, title: 'شحن المحفظة', items: [{ kind: 'wallet', targetId: null, label: 'شحن محفظة تجريبي', amount }] });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">المتجر والاشتراكات</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">كل عمليات الدفع هنا تجريبية بالكامل — تُفتح المحاضرات تلقائياً بعد الشراء دون تحصيل أموال.</p>
      </div>

      <Tabs tabs={[{ id: 'courses', label: 'كورسات' }, { id: 'plans', label: 'اشتراكات' }, { id: 'wallet', label: 'المحفظة' }, { id: 'code', label: 'كود تفعيل' }]} active={tab} onChange={setTab} />

      {tab === 'courses' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {db.courses.filter((c) => c.published).map((c) => {
            const owned = mine.has(c.id);
            return (
              <div key={c.id} className="card overflow-hidden">
                <div className="aspect-[16/8]"><CoverArt name={c.cover} className="h-full w-full" /></div>
                <div className="p-3.5">
                  <p className="truncate text-[13px] font-semibold text-ink">{c.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{gradeName(db, c.gradeId)} · {c.subject}</p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="font-display text-[16px] text-ink">{fmtMoney(c.price)}</span>
                    {owned ? <Badge tone="ok">مشترك</Badge> : <Button size="sm" onClick={() => buyCourse(c.id)}>شراء</Button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'plans' && (
        <div className="grid gap-3 sm:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.kind} className={cn('card p-5', p.best && 'border-gold/50')}>
              {p.best && <Badge tone="gold">الأفضل قيمة</Badge>}
              <p className="mt-2 font-display text-[17px] text-ink">{p.title}</p>
              <p className="mt-1 font-display text-2xl text-ink">{fmtMoney(p.price)}</p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink/60">{p.note}</p>
              <Button className="mt-4 w-full" variant={p.best ? 'gold' : 'primary'} onClick={() => buyPlan(p.kind)}>اشترك</Button>
            </div>
          ))}
        </div>
      )}

      {tab === 'wallet' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <p className="text-[12px] text-muted">رصيد المحفظة</p>
            <p className="mt-1 font-display text-3xl text-ink">{fmtMoney(walletBalance(db, user?.id))}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[100, 200, 500].map((a) => <Button key={a} size="sm" variant="outline" onClick={() => topUp(a)}>شحن {a} ج.م</Button>)}
            </div>
            <p className="mt-3 text-[11px] text-muted">الشحن تجريبي ولا يمثل أموالاً حقيقية.</p>
          </div>
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">آخر الحركات</p>
            <div className="mt-2 space-y-1.5">
              {db.walletEntries.filter((w) => w.studentId === user?.id).slice(0, 5).map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate text-ink/70">{w.label}</span>
                  <span className={cn('shrink-0 font-semibold', w.amount > 0 ? 'text-ok' : 'text-danger')}>{w.amount > 0 ? '+' : ''}{w.amount}</span>
                </div>
              ))}
            </div>
            <Link to="/app/wallet" className="btn-outline btn-sm mt-3">كل الحركات والإيصالات</Link>
          </div>
        </div>
      )}

      {tab === 'code' && (
        <div className="card max-w-md p-5">
          <p className="font-display text-[16px] text-ink">تفعيل كود</p>
          <p className="mt-1 text-[12px] text-ink/60">أدخل كود التفعيل الذي حصلت عليه من السنتر أو من المدرس.</p>
          <div className="mt-3 space-y-2">
            <Input value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="ATLAS-TERM2-2026" />
            <Button onClick={() => {
              const res = activateCode(user!.id, codeInput);
              toast(res.message, res.ok ? 'ok' : 'err');
              if (res.ok) setCodeInput('');
            }}>تفعيل</Button>
          </div>
          <p className="mt-3 text-[11px] text-muted">أكواد تجريبية متاحة: ATLAS-GEO-8814، ATLAS-WALLET-500</p>
        </div>
      )}

      <CheckoutModal open={checkout.open} onClose={() => setCheckout({ open: false, items: [], title: '' })} items={checkout.items} title={checkout.title} />
    </div>
  );
}

export function WalletPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  if (!user) return null;
  const entries = db.walletEntries.filter((w) => w.studentId === user.id);
  const trx = db.transactions.filter((t) => t.studentId === user.id);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">المحفظة والإيصالات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">رصيدك التجريبي وسجل كل معاملة.</p>
        </div>
        <Link to="/app/store" className="btn-primary btn-sm">شحن أو شراء</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[11.5px] text-muted">الرصيد</p><p className="mt-1 font-display text-2xl text-ink">{fmtMoney(walletBalance(db, user.id))}</p></div>
        <div className="card p-4"><p className="text-[11.5px] text-muted">إجمالي المدفوع</p><p className="mt-1 font-display text-2xl text-ink">{fmtMoney(trx.reduce((a, b) => a + b.total, 0))}</p></div>
        <div className="card p-4"><p className="text-[11.5px] text-muted">عدد المعاملات</p><p className="mt-1 font-display text-2xl text-ink">{trx.length}</p></div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line bg-sand/40 px-4 py-3"><p className="font-display text-[15px] text-ink">حركات المحفظة</p></div>
        <div className="divide-y divide-line">
          {entries.map((w) => (
            <div key={w.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0"><p className="truncate text-[12.5px] text-ink/80">{w.label}</p><p className="text-[10.5px] text-muted">{fmtDateTime(w.at)}</p></div>
              <span className={cn('shrink-0 font-display text-[14px]', w.amount > 0 ? 'text-ok' : 'text-danger')}>{w.amount > 0 ? '+' : ''}{fmtMoney(Math.abs(w.amount))}</span>
            </div>
          ))}
          {!entries.length && <p className="px-4 py-6 text-center text-[12px] text-muted">لا حركات بعد.</p>}
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-display text-[17px] text-ink">الإيصالات</h2>
        <div className="space-y-2">
          {trx.map((t) => (
            <div key={t.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-bold text-ink">{t.receiptNo}</p>
                  <p className="text-[10.5px] text-muted">{fmtDateTime(t.createdAt)} · {METHODS.find((m) => m.id === t.method)?.label ?? t.method}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="ok">{t.status === 'paid' ? 'مدفوع (تجريبي)' : 'مسترجع'}</Badge>
                  <span className="font-display text-[15px] text-ink">{fmtMoney(t.total)}</span>
                </div>
              </div>
              <ul className="mt-2 space-y-1 text-[11.5px] text-ink/65">
                {t.items.map((i) => <li key={i.label} className="flex justify-between"><span>{i.label}</span><span>{fmtMoney(i.amount)}</span></li>)}
                {t.discount > 0 && <li className="flex justify-between text-ok"><span>خصم {t.couponCode}</span><span>-{fmtMoney(t.discount)}</span></li>}
              </ul>
              <div className="mt-2 flex gap-2">
                <button className="btn-ghost btn-sm" onClick={() => window.print()}><Icon name="print" className="h-3.5 w-3.5" /> طباعة</button>
              </div>
            </div>
          ))}
          {!trx.length && <EmptyState title="لا إيصالات" desc="بعد أول عملية شراء تجريبية سيظهر الإيصال هنا." />}
        </div>
      </div>
    </div>
  );
}

export function SubscriptionsPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const [code, setCode] = useState('');
  if (!user) return null;
  const subs = subsOf(db, user.id);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">اشتراكاتي</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">كل اشتراكاتك وتواريخ انتهائها ومصدر كل اشتراك.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {subs.map((s) => {
          const active = new Date(s.endAt) > new Date();
          return (
            <div key={s.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-ink">{s.label}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {s.kind === 'course' ? 'كورس' : s.kind === 'term' ? 'اشتراك ترم' : s.kind === 'year' ? 'اشتراك سنة' : s.kind === 'monthly' ? 'اشتراك شهري' : 'محاضرة'}
                    {' · '}{s.source === 'purchase' ? 'شراء' : s.source === 'code' ? 'كود تفعيل' : s.source === 'center' ? 'السنتر' : 'منحة'}
                  </p>
                </div>
                <Badge tone={active ? 'ok' : 'danger'}>{active ? 'ساري' : 'منتهي'}</Badge>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-ink/60">
                <span>من {fmtDate(s.startAt)}</span><span>إلى {fmtDate(s.endAt)}</span>
              </div>
              {s.price > 0 && <p className="mt-1 text-[11px] text-muted">القيمة: {fmtMoney(s.price)}</p>}
            </div>
          );
        })}
        {!subs.length && <EmptyState title="لا اشتراكات" desc="اشترك في كورس أو استخدم كود تفعيل." action={<Link to="/app/store" className="btn-primary btn-sm">المتجر</Link>} />}
      </div>
      <div className="card max-w-md p-5">
        <p className="font-display text-[15px] text-ink">تفعيل كود</p>
        <div className="mt-2 flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ATLAS-XXXX-0000" />
          <Button onClick={() => { const r = activateCode(user.id, code); toast(r.message, r.ok ? 'ok' : 'err'); if (r.ok) setCode(''); }}>تفعيل</Button>
        </div>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [filter, setFilter] = useState('all');
  if (!user) return null;
  const all = visibleNotifications(db, user.id);
  const list = all.filter((n) => filter === 'all' || n.type === filter);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الإشعارات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{all.filter((n) => !n.readBy.includes(user.id)).length} إشعار غير مقروء.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => { markNotificationsRead(user.id); }}>تعليم الكل كمقروء</Button>
      </div>
      <Tabs tabs={[{ id: 'all', label: 'الكل' }, { id: 'announcement', label: 'إعلانات' }, { id: 'exam', label: 'امتحانات' }, { id: 'billing', label: 'مالي' }, { id: 'support', label: 'دعم' }]} active={filter} onChange={setFilter} />
      <div className="card divide-y divide-line">
        {list.map((n) => {
          const unread = !n.readBy.includes(user.id);
          return (
            <div key={n.id} className={cn('px-4 py-3', unread && 'bg-gold/[0.04]')}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold text-ink">{n.title}{unread && <span className="ms-1.5 inline-block h-1.5 w-1.5 rounded-full bg-gold" />}</p>
                <span className="shrink-0 text-[10.5px] text-muted">{timeAgo(n.createdAt)}</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-6 text-ink/65">{n.body}</p>
            </div>
          );
        })}
        {!list.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا إشعارات في هذا التصنيف.</p>}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', parentPhone: user?.parentPhone ?? '', governorate: user?.governorate ?? '', password: '' });
  if (!user) return null;
  const sessions = db.sessions.filter((s) => s.userId === user.id);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">الملف الشخصي</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">{gradeName(db, user.gradeId)} · انضم {fmtDate(user.joinedAt)}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card p-5">
          <p className="font-display text-[16px] text-ink">بياناتي</p>
          <div className="mt-3 space-y-3">
            <Field label="الاسم"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="رقم الهاتف"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="رقم ولي الأمر"><Input value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /></Field>
            </div>
            <Field label="المحافظة"><Input value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} /></Field>
            <Field label="كلمة مرور جديدة (اختياري)"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="اتركها فارغة لعدم التغيير" /></Field>
            <div className="flex gap-2">
              <Button onClick={() => {
                updateProfile(user.id, { name: form.name, phone: form.phone, parentPhone: form.parentPhone, governorate: form.governorate, ...(form.password ? { password: form.password } : {}) });
                toast('تم حفظ البيانات');
              }}>حفظ</Button>
              <Link to="/app/store" className="btn-outline">المتجر</Link>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="card p-5">
            <p className="font-display text-[16px] text-ink">الجلسات والأجهزة</p>
            <div className="mt-2 space-y-2">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ink">{s.device} {s.current && <Badge tone="ok">هذا الجهاز</Badge>}</p>
                    <p className="text-[10.5px] text-muted">{s.where} · {timeAgo(s.at)}</p>
                  </div>
                  {!s.current && <button className="btn-ghost btn-sm text-danger" onClick={() => { revokeSession(s.id); toast('تم إنهاء الجلسة'); }}>إنهاء</button>}
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <p className="font-display text-[16px] text-ink">إجراءات الحساب</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => { resetDemo(); toast('تم إعادة ضبط البيانات التجريبية'); }}>إعادة ضبط البيانات</Button>
              <Button size="sm" variant="danger" onClick={() => { signOut(); }}>تسجيل الخروج</Button>
            </div>
            <p className="mt-2 text-[11px] text-muted">«إعادة الضبط» تعيد بيانات العرض الأصلية وتحذف تعديلاتك في هذا المتصفح.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentSupportPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('مشكلة تقنية');
  const [body, setBody] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  if (!user) return null;
  const tickets = db.tickets.filter((t) => t.studentId === user.id);
  const open = tickets.find((t) => t.id === openId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">الدعم الفني</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">افتح تذكرة وسيرد فريق الدعم. الردود في النسخة التجريبية يكتبها المساعد من لوحة المدرس.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card p-5">
          <p className="font-display text-[16px] text-ink">تذكرة جديدة</p>
          <div className="mt-3 space-y-3">
            <Field label="الموضوع"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="مثال: الفيديو لا يعمل" /></Field>
            <Field label="التصنيف">
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {['مشكلة تقنية', 'الاشتراكات والدفع', 'المحتوى والامتحانات', 'السنتر', 'أخرى'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="التفاصيل"><Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="اشرح المشكلة بالتفصيل..." /></Field>
            <Button onClick={() => {
              if (!subject.trim() || body.trim().length < 10) { toast('اكتب موضوعاً ووصفاً واضحاً', 'err'); return; }
              createTicket(user.id, subject.trim(), category, body.trim());
              setSubject(''); setBody('');
              toast('تم إنشاء التذكرة');
            }}>إرسال التذكرة</Button>
          </div>
        </div>

        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-ink">{t.subject}</p>
                  <p className="text-[10.5px] text-muted">{t.category} · {fmtDateTime(t.createdAt)}</p>
                </div>
                <Badge tone={t.status === 'open' ? 'warn' : t.status === 'answered' ? 'ok' : 'neutral'}>
                  {t.status === 'open' ? 'مفتوحة' : t.status === 'answered' ? 'تم الرد' : 'مغلقة'}
                </Badge>
              </div>
              <div className="mt-2 space-y-1.5">
                {t.messages.slice(-2).map((m) => (
                  <p key={m.id} className={cn('rounded-lg px-2.5 py-1.5 text-[11.5px] leading-5', m.from === 'support' ? 'bg-ok/10 text-ink/75' : 'bg-sand/60 text-ink/70')}>
                    <strong className="text-[10px] text-muted">{m.from === 'support' ? 'الدعم' : 'أنت'}: </strong>{m.body}
                  </p>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <button className="btn-ghost btn-sm" onClick={() => { setOpenId(t.id); setReply(''); }}>فتح المحادثة</button>
              </div>
            </div>
          ))}
          {!tickets.length && <EmptyState icon="support" title="لا تذاكر بعد" desc="افتح تذكرة من النموذج المجاور." />}
        </div>
      </div>

      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.subject ?? 'تذكرة'} size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpenId(null)}>إغلاق</Button>
          <Button onClick={() => { if (reply.trim()) { replyTicket(open!.id, reply.trim(), 'user'); setReply(''); toast('تم إرسال الرد'); } }}>إرسال</Button></>}>
        <div className="space-y-2">
          {open?.messages.map((m) => (
            <div key={m.id} className={cn('rounded-xl px-3 py-2 text-[12.5px] leading-6', m.from === 'support' ? 'bg-ok/10' : 'bg-sand/60')}>
              <p className="text-[10px] font-bold text-muted">{m.from === 'support' ? 'فريق الدعم' : 'أنت'} · {fmtDateTime(m.at)}</p>
              <p className="mt-1 text-ink/80">{m.body}</p>
            </div>
          ))}
          <Textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="اكتب ردك..." />
        </div>
      </Modal>
    </div>
  );
}
