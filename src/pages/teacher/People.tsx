import { useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { grantSubscription, registerStudent, toggleStudentActive, toggleSubscription, upsertAssistant } from '@/lib/actions';
import { gradeName, subsOf } from '@/lib/selectors';
import { fmtDate, fmtMoney, timeAgo } from '@/lib/format';
import type { GradeId, SubKind, User } from '@/data/types';
import Icon from '@/components/Icon';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Switch, Tabs, cn, useToast } from '@/components/ui';

const newId = (p: string) => `${p}-${Date.now().toString(36)}`;

export function StudentsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [add, setAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', parentPhone: '', governorate: 'القاهرة', gradeId: 'sec3' as GradeId, password: 'demo1234' });
  const students = db.users.filter((u) => u.role === 'student' && (grade === 'all' || u.gradeId === grade) && (!q || u.name.includes(q) || u.phone.includes(q)));
  const open = db.users.find((u) => u.id === openId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الطلاب</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{db.users.filter((u) => u.role === 'student').length} طالب مسجل في النسخة التجريبية.</p>
        </div>
        <Button size="sm" onClick={() => setAdd(true)}><Icon name="plus" className="h-4 w-4" /> إضافة طالب</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو الهاتف..." className="max-w-xs" />
        <Select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-auto">
          <option value="all">كل الصفوف</option>
          {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الطالب</th><th>الصف</th><th>الهاتف</th><th>XP</th><th>الاشتراكات</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td className="font-semibold text-ink/85">{s.name}</td>
                <td className="text-ink/60">{gradeName(db, s.gradeId)}</td>
                <td className="text-ink/60" dir="ltr">{s.phone}</td>
                <td className="font-display">{s.xp}</td>
                <td>{subsOf(db, s.id).length}</td>
                <td><Badge tone={s.active ? 'ok' : 'danger'}>{s.active ? 'نشط' : 'موقوف'}</Badge></td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => setOpenId(s.id)}><Icon name="eye" className="h-3.5 w-3.5" /></button>
                    <button className="btn-ghost btn-sm" onClick={() => { toggleStudentActive(s.id); toast(s.active ? 'تم إيقاف الحساب' : 'تم تنشيط الحساب'); }}><Icon name="lock" className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.name ?? 'طالب'} size="lg" footer={<Button variant="ghost" onClick={() => setOpenId(null)}>إغلاق</Button>}>
        {open && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-4">
              {[['الصف', gradeName(db, open.gradeId)], ['الهاتف', open.phone], ['ولي الأمر', open.parentPhone ?? '—'], ['XP', String(open.xp)]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-sand/50 px-2.5 py-2"><p className="text-[10px] text-muted">{k}</p><p className="font-semibold text-ink/80">{v}</p></div>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-bold text-ink/70">الاشتراكات</p>
              <div className="space-y-1">
                {subsOf(db, open.id).map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-line px-2.5 py-1.5 text-[12px]">
                    <span className="truncate text-ink/75">{s.label}</span>
                    <span className="text-[10.5px] text-muted">حتى {fmtDate(s.endAt)}</span>
                  </div>
                ))}
                {!subsOf(db, open.id).length && <p className="text-[11.5px] text-muted">لا اشتراكات.</p>}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-bold text-ink/70">آخر الامتحانات</p>
              <div className="space-y-1">
                {db.attempts.filter((a) => a.studentId === open.id).slice(0, 5).map((a) => {
                  const exam = db.exams.find((e) => e.id === a.examId);
                  const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
                  return (
                    <div key={a.id} className="flex items-center justify-between rounded-lg border border-line px-2.5 py-1.5 text-[12px]">
                      <span className="truncate text-ink/75">{exam?.title ?? 'امتحان'}</span>
                      <Badge tone={pct >= 60 ? 'ok' : 'danger'}>{pct}%</Badge>
                    </div>
                  );
                })}
                {!db.attempts.some((a) => a.studentId === open.id) && <p className="text-[11.5px] text-muted">لا محاولات بعد.</p>}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-bold text-ink/70">الواجبات</p>
              <div className="space-y-1">
                {db.homeworks.filter((h) => h.studentId === open.id).map((h) => {
                  const l = db.lectures.find((x) => x.id === h.lectureId);
                  return (
                    <div key={h.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[12px]">
                      <span className="truncate text-ink/75">{l?.title}</span>
                      <Badge tone={h.grade !== null ? 'ok' : h.submittedAt ? 'warn' : 'neutral'}>{h.grade !== null ? `${h.grade}/10` : h.submittedAt ? 'بانتظار التصحيح' : 'لم يُسلَّم'}</Badge>
                    </div>
                  );
                })}
                {!db.homeworks.some((h) => h.studentId === open.id) && <p className="text-[11.5px] text-muted">لا واجبات.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={add} onClose={() => setAdd(false)} title="إضافة طالب" footer={<><Button variant="ghost" onClick={() => setAdd(false)}>إلغاء</Button>
        <Button onClick={() => {
          if (!form.name.trim() || !form.phone.trim()) { toast('الاسم والهاتف مطلوبان', 'err'); return; }
          const res = registerStudent(form);
          toast(res.ok ? 'تمت إضافة الطالب' : res.message, res.ok ? 'ok' : 'err');
          if (res.ok) setAdd(false);
        }}>إضافة</Button></>}>
        <div className="space-y-3">
          <Field label="الاسم"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="الهاتف"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" /></Field>
            <Field label="هاتف ولي الأمر"><Input value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} dir="ltr" /></Field>
            <Field label="الصف"><Select value={form.gradeId} onChange={(e) => setForm({ ...form, gradeId: e.target.value as GradeId })}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
            <Field label="كلمة المرور"><Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function SubscriptionsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [tab, setTab] = useState('active');
  const [grant, setGrant] = useState(false);
  const [form, setForm] = useState({ studentId: db.users.find((u) => u.role === 'student')?.id ?? '', label: 'منحة اشتراك ترم', days: 120, kind: 'term' as SubKind });
  const list = db.subscriptions.filter((s) => tab === 'all' || (tab === 'active' ? s.active && new Date(s.endAt) > new Date() : !s.active || new Date(s.endAt) <= new Date()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الاشتراكات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{db.subscriptions.filter((s) => s.active).length} اشتراك نشط من {db.subscriptions.length}.</p>
        </div>
        <Button size="sm" onClick={() => setGrant(true)}><Icon name="plus" className="h-4 w-4" /> منح اشتراك</Button>
      </div>
      <Tabs tabs={[{ id: 'active', label: 'نشط' }, { id: 'expired', label: 'منتهي/موقوف' }, { id: 'all', label: 'الكل' }]} active={tab} onChange={setTab} />
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الطالب</th><th>الاشتراك</th><th>المصدر</th><th>من</th><th>إلى</th><th>القيمة</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {list.map((s) => {
              const u = db.users.find((x) => x.id === s.studentId);
              const live = s.active && new Date(s.endAt) > new Date();
              return (
                <tr key={s.id}>
                  <td className="font-semibold text-ink/85">{u?.name ?? '—'}</td>
                  <td className="text-ink/70">{s.label}</td>
                  <td><Badge tone={s.source === 'purchase' ? 'gold' : s.source === 'code' ? 'navy' : 'neutral'}>{s.source === 'purchase' ? 'شراء' : s.source === 'code' ? 'كود' : s.source === 'center' ? 'سنتر' : 'منحة'}</Badge></td>
                  <td className="text-ink/55">{fmtDate(s.startAt)}</td>
                  <td className="text-ink/55">{fmtDate(s.endAt)}</td>
                  <td>{fmtMoney(s.price)}</td>
                  <td><Badge tone={live ? 'ok' : 'danger'}>{live ? 'نشط' : s.active ? 'منتهي' : 'موقوف'}</Badge></td>
                  <td><button className="btn-ghost btn-sm" onClick={() => { toggleSubscription(s.id); toast(s.active ? 'تم إيقاف الاشتراك' : 'تم تنشيط الاشتراك'); }}>{s.active ? 'إيقاف' : 'تنشيط'}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <div className="p-4"><EmptyState icon="shield" title="لا اشتراكات في هذا التصنيف" /></div>}
      </div>

      <Modal open={grant} onClose={() => setGrant(false)} title="منح اشتراك" footer={<><Button variant="ghost" onClick={() => setGrant(false)}>إلغاء</Button>
        <Button onClick={() => { grantSubscription(form.studentId, form.label, form.days, form.kind); toast('تم منح الاشتراك'); setGrant(false); }}>منح</Button></>}>
        <div className="space-y-3">
          <Field label="الطالب"><Select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>{db.users.filter((u) => u.role === 'student').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
          <Field label="اسم الاشتراك"><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="المدة (يوم)"><Input type="number" value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })} /></Field>
            <Field label="النوع"><Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as SubKind })}><option value="term">ترم</option><option value="year">سنة</option><option value="monthly">شهر</option><option value="course">كورس</option></Select></Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}

const PERMS = [
  { id: 'content', label: 'إدارة المحتوى والكورسات' },
  { id: 'exams', label: 'الامتحانات والأسئلة' },
  { id: 'students', label: 'الطلاب والاشتراكات' },
  { id: 'support', label: 'الدعم الفني' },
  { id: 'reports', label: 'التقارير' },
  { id: 'center', label: 'السنتر والحضور' },
];

export function AssistantsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [edit, setEdit] = useState<User | null>(null);
  const assistants = db.users.filter((u) => u.role === 'assistant');
  const blank = (): User => ({ id: newId('u-asst'), role: 'assistant', name: '', phone: '', password: 'demo1234', xp: 0, joinedAt: new Date().toISOString(), active: true, permissions: ['content', 'exams'], demo: true });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">المساعدون</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">حسابات بصلاحيات محددة تساعد في إدارة المنصة.</p>
        </div>
        <Button size="sm" onClick={() => setEdit(blank())}><Icon name="plus" className="h-4 w-4" /> مساعد جديد</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {assistants.map((a) => (
          <div key={a.id} className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-bold text-ink">{a.name}</p>
                <p className="text-[11px] text-muted" dir="ltr">{a.phone}</p>
              </div>
              <Badge tone={a.active ? 'ok' : 'danger'}>{a.active ? 'نشط' : 'موقوف'}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {(a.permissions ?? []).map((p) => <Badge key={p}>{PERMS.find((x) => x.id === p)?.label ?? p}</Badge>)}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10.5px] text-muted">آخر دخول {timeAgo(a.joinedAt)}</span>
              <button className="btn-ghost btn-sm" onClick={() => setEdit(a)}><Icon name="edit" className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        {!assistants.length && <EmptyState icon="users" title="لا مساعدون" desc="أضف مساعداً بصلاحيات محددة." />}
      </div>

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.name ? 'تعديل مساعد' : 'مساعد جديد'} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>إلغاء</Button>
          <Button onClick={() => { if (!edit.name.trim()) { toast('اكتب الاسم', 'err'); return; } upsertAssistant(edit); toast('تم الحفظ'); setEdit(null); }}>حفظ</Button></>}>
          <div className="space-y-3">
            <Field label="الاسم"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="الهاتف"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} dir="ltr" /></Field>
              <Field label="كلمة المرور"><Input value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>
            </div>
            <div>
              <p className="label">الصلاحيات</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMS.map((p) => {
                  const has = (edit.permissions ?? []).includes(p.id);
                  return (
                    <label key={p.id} className={cn('flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px]', has ? 'border-gold bg-gold/5' : 'border-line')}>
                      <input type="checkbox" checked={has} className="accent-[rgb(var(--c-gold))]" onChange={() => setEdit({ ...edit, permissions: has ? (edit.permissions ?? []).filter((x) => x !== p.id) : [...(edit.permissions ?? []), p.id] })} />
                      {p.label}
                    </label>
                  );
                })}
              </div>
            </div>
            <Switch checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label="الحساب نشط" />
          </div>
        </Modal>
      )}
    </div>
  );
}
