import { useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { createCodes, createCoupon, sendAnnouncement, toggleCoupon } from '@/lib/actions';
import { fmtDate, timeAgo } from '@/lib/format';
import type { GradeId } from '@/data/types';
import Icon from '@/components/Icon';
import { Badge, Button, EmptyState, Field, Input, Select, Switch, Tabs, Textarea, useToast } from '@/components/ui';

const KIND_LABEL: Record<string, string> = { course: 'كورس', term: 'ترم', year: 'سنة', wallet: 'رصيد محفظة' };

export function CodesAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [form, setForm] = useState({ batch: 'دفعة ديسمبر', kind: 'term' as 'course' | 'term' | 'year' | 'wallet', value: 600, count: 10, targetId: '' });
  const [made, setMade] = useState<string[]>([]);
  const [tab, setTab] = useState('all');
  const list = db.codes.filter((c) => tab === 'all' || (tab === 'used' ? c.usedBy : !c.usedBy));

  const copy = (text: string) => { navigator.clipboard?.writeText(text); toast('تم النسخ'); };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">أكواد التفعيل</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">أكواد تُطبع للسنتر أو تُرسل للطلاب لفتح المحتوى بدون دفع إلكتروني.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="card space-y-3 p-5">
          <p className="font-display text-[15px] text-ink">توليد دفعة أكواد</p>
          <Field label="اسم الدفعة"><Input value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نوع الكود">
              <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as typeof form.kind })}>
                <option value="term">اشتراك ترم</option><option value="year">اشتراك سنة</option><option value="course">كورس محدد</option><option value="wallet">رصيد محفظة</option>
              </Select>
            </Field>
            <Field label="القيمة (ج.م)"><Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} /></Field>
            <Field label="عدد الأكواد"><Input type="number" value={form.count} onChange={(e) => setForm({ ...form, count: Math.min(100, Number(e.target.value)) })} /></Field>
            {form.kind === 'course' && (
              <Field label="الكورس"><Select value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })}>
                <option value="">اختر</option>{db.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select></Field>
            )}
          </div>
          <Button onClick={() => {
            if (form.kind === 'course' && !form.targetId) { toast('اختر الكورس', 'err'); return; }
            const codes = createCodes(form.batch, form.kind, form.value, form.count, form.targetId || null);
            setMade(codes);
            toast(`تم توليد ${codes.length} كود`);
          }}>توليد</Button>
          <p className="text-[11px] text-muted">الأكواد تُولَّد محلياً في هذه النسخة التجريبية ولا تُرسل لأي خدمة خارجية.</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[15px] text-ink">آخر دفعة مولَّدة</p>
            {made.length > 0 && <button className="btn-ghost btn-sm" onClick={() => copy(made.join('\n'))}><Icon name="copy" className="h-3.5 w-3.5" /> نسخ الكل</button>}
          </div>
          {made.length ? (
            <div className="mt-2 grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto text-[11.5px]" dir="ltr">
              {made.map((c) => <button key={c} onClick={() => copy(c)} className="rounded border border-line px-2 py-1 text-start font-mono hover:border-gold/50">{c}</button>)}
            </div>
          ) : <p className="mt-2 text-[11.5px] text-muted">لم تولّد أكواداً بعد.</p>}
        </div>
      </div>

      <Tabs tabs={[{ id: 'all', label: 'الكل', count: db.codes.length }, { id: 'unused', label: 'غير مستخدمة' }, { id: 'used', label: 'مستخدمة' }]} active={tab} onChange={setTab} />
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>الدفعة</th><th>الحالة</th><th>استخدمه</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => {
              const user = db.users.find((u) => u.id === c.usedBy);
              return (
                <tr key={c.id}>
                  <td className="font-mono text-[12px]" dir="ltr">{c.code}</td>
                  <td><Badge tone="navy">{KIND_LABEL[c.kind]}</Badge></td>
                  <td>{c.value}</td>
                  <td className="text-ink/60">{c.batch}</td>
                  <td><Badge tone={c.usedBy ? 'neutral' : 'ok'}>{c.usedBy ? 'مستخدم' : 'متاح'}</Badge></td>
                  <td className="text-ink/60">{user?.name ?? '—'}{c.usedAt && <span className="text-[10px] text-muted"> · {fmtDate(c.usedAt)}</span>}</td>
                  <td><button className="btn-ghost btn-sm" onClick={() => copy(c.code)}><Icon name="copy" className="h-3.5 w-3.5" /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <div className="p-4"><EmptyState icon="qr" title="لا أكواد" desc="ولّد دفعة من النموذج بالأعلى." /></div>}
      </div>
    </div>
  );
}

export function CouponsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [form, setForm] = useState({ code: '', percent: 10, limit: 100, expires: '' });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">كوبونات الخصم</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">كوبونات بنسبة مئوية تُطبَّق داخل صفحة الدفع التجريبية.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="card space-y-3 p-5">
          <p className="font-display text-[15px] text-ink">كوبون جديد</p>
          <Field label="الكود"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="ATLAS20" dir="ltr" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نسبة الخصم %"><Input type="number" value={form.percent} onChange={(e) => setForm({ ...form, percent: Number(e.target.value) })} /></Field>
            <Field label="حد الاستخدام"><Input type="number" value={form.limit} onChange={(e) => setForm({ ...form, limit: Number(e.target.value) })} /></Field>
          </div>
          <Field label="تاريخ الانتهاء (اختياري)"><Input type="date" value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} /></Field>
          <Button onClick={() => {
            if (!form.code.trim()) { toast('اكتب الكود', 'err'); return; }
            createCoupon(form.code, form.percent, form.limit, form.expires ? new Date(form.expires).toISOString() : null);
            setForm({ code: '', percent: 10, limit: 100, expires: '' });
            toast('تم إنشاء الكوبون');
          }}>إنشاء</Button>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>الكود</th><th>الخصم</th><th>الاستخدام</th><th>الانتهاء</th><th>الحالة</th><th></th></tr></thead>
            <tbody>
              {db.coupons.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono text-[12px]" dir="ltr">{c.code}</td>
                  <td className="font-display">{c.percent}%</td>
                  <td className="text-ink/60">{c.used}/{c.usageLimit}</td>
                  <td className="text-ink/60">{c.expiresAt ? fmtDate(c.expiresAt) : 'بدون'}</td>
                  <td><Badge tone={c.active ? 'ok' : 'danger'}>{c.active ? 'نشط' : 'موقوف'}</Badge></td>
                  <td><button className="btn-ghost btn-sm" onClick={() => { toggleCoupon(c.id); toast(c.active ? 'تم إيقاف الكوبون' : 'تم تنشيط الكوبون'); }}>{c.active ? 'إيقاف' : 'تنشيط'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [form, setForm] = useState({ title: '', body: '', audience: 'all' as 'all' | 'grade', gradeId: 'sec3' as GradeId, push: true });
  const sent = db.notifications.filter((n) => n.type === 'announcement');
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">الإشعارات والإعلانات</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">أرسل إعلاناً لكل الطلاب أو لصف محدد. يظهر فوراً في صفحة إشعارات الطالب.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card space-y-3 p-5">
          <Field label="عنوان الإعلان"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="نص الإعلان"><Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="الجمهور"><Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as 'all' | 'grade' })}><option value="all">كل الطلاب</option><option value="grade">صف محدد</option></Select></Field>
            {form.audience === 'grade' && <Field label="الصف"><Select value={form.gradeId} onChange={(e) => setForm({ ...form, gradeId: e.target.value as GradeId })}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>}
          </div>
          <Switch checked={form.push} onChange={(v) => setForm({ ...form, push: v })} label="إشعار فوري داخل المنصة" />
          <Button onClick={() => {
            if (!form.title.trim() || form.body.trim().length < 5) { toast('اكتب عنواناً ونصاً واضحاً', 'err'); return; }
            sendAnnouncement(form.title.trim(), form.body.trim(), form.audience, form.audience === 'grade' ? form.gradeId : undefined);
            setForm({ ...form, title: '', body: '' });
            toast('تم إرسال الإعلان');
          }}>إرسال</Button>
          <p className="text-[11px] text-muted">لا يُرسل أي SMS أو واتساب حقيقي في النسخة التجريبية.</p>
        </div>
        <div className="space-y-2">
          {sent.map((n) => (
            <div key={n.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold text-ink">{n.title}</p>
                <Badge>{n.audience === 'all' ? 'كل الطلاب' : db.grades.find((g) => g.id === n.gradeId)?.name}</Badge>
              </div>
              <p className="mt-1 text-[12px] leading-6 text-ink/65">{n.body}</p>
              <p className="mt-1 text-[10.5px] text-muted">{timeAgo(n.createdAt)} · قرأه {n.readBy.length}</p>
            </div>
          ))}
          {!sent.length && <EmptyState icon="bell" title="لا إعلانات" desc="أرسل أول إعلان من النموذج." />}
        </div>
      </div>
    </div>
  );
}
