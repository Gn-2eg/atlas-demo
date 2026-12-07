import { useMemo, useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { closeTicket, replyTicket, saveSettings } from '@/lib/actions';
import { gradeName, hasLectureAccess, studentStats, teacherStats } from '@/lib/selectors';
import { fmtDate, fmtDateTime, fmtMoney, timeAgo } from '@/lib/format';
import type { Settings } from '@/data/types';
import Icon from '@/components/Icon';
import { Bars, Donut } from '@/components/charts';
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Switch, Tabs, Textarea, cn, useToast } from '@/components/ui';

export function SupportAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const list = db.tickets.filter((t) => tab === 'all' || (tab === 'open' ? t.status !== 'closed' : t.status === 'closed'));
  const open = db.tickets.find((t) => t.id === openId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">الدعم الفني</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">{db.tickets.filter((t) => t.status !== 'closed').length} تذكرة مفتوحة من {db.tickets.length}.</p>
      </div>
      <Tabs tabs={[{ id: 'open', label: 'مفتوحة' }, { id: 'closed', label: 'مغلقة' }, { id: 'all', label: 'الكل' }]} active={tab} onChange={setTab} />
      <div className="space-y-2">
        {list.map((t) => {
          const student = db.users.find((u) => u.id === t.studentId);
          return (
            <div key={t.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">{t.subject}</p>
                  <p className="text-[10.5px] text-muted">{student?.name ?? 'طالب'} · {t.category} · {timeAgo(t.createdAt)}</p>
                </div>
                <Badge tone={t.status === 'open' ? 'warn' : t.status === 'answered' ? 'ok' : 'neutral'}>{t.status === 'open' ? 'مفتوحة' : t.status === 'answered' ? 'تم الرد' : 'مغلقة'}</Badge>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[12px] leading-6 text-ink/60">{t.messages[0]?.body}</p>
              <div className="mt-2 flex gap-2">
                <button className="btn-ghost btn-sm" onClick={() => { setOpenId(t.id); setReply(''); }}>فتح</button>
                {t.status !== 'closed' && <button className="btn-ghost btn-sm text-danger" onClick={() => { closeTicket(t.id); toast('تم إغلاق التذكرة'); }}>إغلاق</button>}
              </div>
            </div>
          );
        })}
        {!list.length && <EmptyState icon="support" title="لا تذاكر" desc="ستظهر تذاكر الطلاب هنا." />}
      </div>

      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.subject ?? 'تذكرة'} size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpenId(null)}>إغلاق</Button>
          <Button onClick={() => { if (open && reply.trim()) { replyTicket(open.id, reply.trim(), 'support'); setReply(''); toast('تم إرسال الرد'); } }}>إرسال الرد</Button></>}>
        <div className="space-y-2">
          {open?.messages.map((m) => (
            <div key={m.id} className={cn('rounded-xl px-3 py-2 text-[12.5px] leading-6', m.from === 'support' ? 'bg-ok/10' : 'bg-sand/60')}>
              <p className="text-[10px] font-bold text-muted">{m.from === 'support' ? 'الدعم' : 'الطالب'} · {fmtDateTime(m.at)}</p>
              <p className="mt-1 text-ink/80">{m.body}</p>
            </div>
          ))}
          <Textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="اكتب ردك للطالب..." />
        </div>
      </Modal>
    </div>
  );
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function ReportsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const s = teacherStats(db);
  const [tab, setTab] = useState('students');

  const gradePerf = useMemo(() => db.grades.map((g) => {
    const attempts = db.attempts.filter((a) => a.status === 'submitted' && db.exams.find((e) => e.id === a.examId)?.gradeId === g.id);
    const avg = attempts.length ? Math.round(attempts.reduce((a, b) => a + (b.maxScore ? (b.score / b.maxScore) * 100 : 0), 0) / attempts.length) : 0;
    return { label: g.short, value: avg };
  }), [db]);

  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    db.transactions.filter((t) => t.status === 'paid').forEach((t) => {
      const k = new Intl.DateTimeFormat('ar-EG', { month: 'short', year: '2-digit' }).format(new Date(t.createdAt));
      map.set(k, (map.get(k) ?? 0) + t.total);
    });
    return [...map.entries()];
  }, [db.transactions]);

  const watchRows = useMemo(() => db.lectures.filter((l) => l.published).map((l) => {
    const eligible = db.users.filter((u) => u.role === 'student' && hasLectureAccess(db, u.id, l)).length;
    const rows = db.progress.filter((p) => p.lectureId === l.id);
    const opened = rows.length;
    const completed = rows.filter((p) => p.completed).length;
    const avgPosition = rows.length
      ? Math.round(rows.reduce((a, p) => a + Math.min(100, Math.round((p.positionSec / Math.max(1, l.durationSec)) * 100)), 0) / rows.length)
      : 0;
    return {
      id: l.id,
      title: l.title,
      course: db.courses.find((c) => c.id === l.courseId)?.title ?? '',
      eligible, opened, completed, avgPosition,
      completion: opened ? Math.round((completed / opened) * 100) : 0,
    };
  }), [db]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">التقارير</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">أرقام محسوبة مباشرة من بيانات هذه النسخة — قابلة للتصدير CSV.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => {
          if (tab === 'students') downloadCsv('atlas-students.csv', [['الطالب', 'الصف', 'الهاتف', 'XP', 'اشتراكات', 'امتحانات', 'متوسط%'], ...db.users.filter((u) => u.role === 'student').map((u) => {
            const st = studentStats(db, u.id);
            return [u.name, gradeName(db, u.gradeId), u.phone, u.xp, db.subscriptions.filter((x) => x.studentId === u.id).length, st.attempts, st.avg];
          })]);
          else if (tab === 'revenue') downloadCsv('atlas-revenue.csv', [['الإيصال', 'التاريخ', 'الطريقة', 'الإجمالي', 'الخصم', 'الحالة'], ...db.transactions.map((t) => [t.receiptNo, t.createdAt.slice(0, 10), t.method, t.total, t.discount, t.status])]);
          else if (tab === 'watch') downloadCsv('atlas-lectures-watch.csv', [['المحاضرة', 'الكورس', 'طلاب لديهم وصول', 'فتحوا', 'أكملوا', 'نسبة الإكمال من الفتح', 'متوسط موضع المشاهدة %'], ...watchRows.map((r) => [r.title, r.course, r.eligible, r.opened, r.completed, r.completion, r.avgPosition])]);
          else downloadCsv('atlas-results.csv', [['الطالب', 'الامتحان', 'الدرجة', 'من', '%', 'التاريخ'], ...db.attempts.filter((a) => a.status === 'submitted').map((a) => [db.users.find((u) => u.id === a.studentId)?.name ?? '', db.exams.find((e) => e.id === a.examId)?.title ?? '', a.score, a.maxScore, a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0, (a.submittedAt ?? '').slice(0, 10)])]);
          toast('تم تصدير الملف');
        }}><Icon name="download" className="h-4 w-4" /> تصدير CSV</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4"><p className="text-[11.5px] text-muted">الإيرادات</p><p className="mt-1 font-display text-2xl text-ink">{fmtMoney(s.revenue)}</p></div>
        <div className="card p-4"><p className="text-[11.5px] text-muted">متوسط الدرجات</p><p className="mt-1 font-display text-2xl text-ink">{s.avg}%</p></div>
        <div className="card p-4"><p className="text-[11.5px] text-muted">مشاهدة محاضرات</p><p className="mt-1 font-display text-2xl text-ink">{s.watched}</p></div>
        <div className="card p-4"><p className="text-[11.5px] text-muted">اشتراكات نشطة</p><p className="mt-1 font-display text-2xl text-ink">{s.subs}</p></div>
      </div>

      <Tabs tabs={[{ id: 'students', label: 'الطلاب' }, { id: 'revenue', label: 'الإيرادات' }, { id: 'results', label: 'النتائج' }, { id: 'watch', label: 'مشاهدة المحاضرات' }]} active={tab} onChange={setTab} />

      {tab === 'students' && (
        <>
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">متوسط الأداء لكل صف</p>
            <div className="mt-3"><Bars data={gradePerf} /></div>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>الطالب</th><th>الصف</th><th>XP</th><th>اشتراكات</th><th>امتحانات</th><th>المتوسط</th><th>محاضرات مكتملة</th></tr></thead>
              <tbody>
                {db.users.filter((u) => u.role === 'student').map((u) => {
                  const st = studentStats(db, u.id);
                  return (
                    <tr key={u.id}>
                      <td className="font-semibold text-ink/85">{u.name}</td>
                      <td className="text-ink/60">{gradeName(db, u.gradeId)}</td>
                      <td>{u.xp}</td>
                      <td>{db.subscriptions.filter((x) => x.studentId === u.id).length}</td>
                      <td>{st.attempts}</td>
                      <td><Badge tone={st.avg >= 75 ? 'ok' : st.avg >= 50 ? 'warn' : 'danger'}>{st.avg}%</Badge></td>
                      <td>{st.completed}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'revenue' && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">الإيرادات حسب الشهر</p>
            <div className="mt-3 space-y-2">
              {monthly.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-[12.5px]"><span className="text-ink/70">{k}</span><span className="font-semibold text-ink">{fmtMoney(v)}</span></div>
              ))}
              {!monthly.length && <p className="text-[12px] text-muted">لا معاملات.</p>}
            </div>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>الإيصال</th><th>التاريخ</th><th>الطريقة</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
              <tbody>
                {db.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="font-mono text-[11.5px]" dir="ltr">{t.receiptNo}</td>
                    <td className="text-ink/60">{fmtDate(t.createdAt)}</td>
                    <td><Badge>{t.method}</Badge></td>
                    <td className="font-display">{fmtMoney(t.total)}</td>
                    <td><Badge tone={t.status === 'paid' ? 'ok' : 'danger'}>{t.status === 'paid' ? 'مدفوع' : 'مسترجع'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'watch' && (
        <>
          <div className="card p-4 text-[11.5px] leading-6 text-ink/65">
            الأرقام محسوبة من سجلات المشاهدة داخل هذه النسخة: «فتحوا» = طلاب بدأوا تشغيل المحاضرة، «أكملوا» = سجّلوا إتمامها.
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>المحاضرة</th><th>الكورس</th><th>لديهم وصول</th><th>فتحوا</th><th>أكملوا</th><th>نسبة الإكمال</th><th>متوسط موضع المشاهدة</th></tr></thead>
              <tbody>
                {watchRows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-ink/85">{r.title}</td>
                    <td className="text-ink/60">{r.course}</td>
                    <td>{r.eligible}</td>
                    <td>{r.opened}</td>
                    <td>{r.completed}</td>
                    <td><Badge tone={r.completion >= 60 ? 'ok' : r.completion > 0 ? 'warn' : 'neutral'}>{r.completion}%</Badge></td>
                    <td>{r.avgPosition}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'results' && (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>الطالب</th><th>الامتحان</th><th>الدرجة</th><th>النسبة</th><th>التاريخ</th></tr></thead>
            <tbody>
              {db.attempts.filter((a) => a.status === 'submitted').map((a) => {
                const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
                return (
                  <tr key={a.id}>
                    <td className="font-semibold text-ink/85">{db.users.find((u) => u.id === a.studentId)?.name}</td>
                    <td className="text-ink/70">{db.exams.find((e) => e.id === a.examId)?.title}</td>
                    <td>{a.score} / {a.maxScore}</td>
                    <td><Badge tone={pct >= 60 ? 'ok' : 'danger'}>{pct}%</Badge></td>
                    <td className="text-ink/55">{fmtDate(a.submittedAt ?? a.startedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ActivityAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const [kind, setKind] = useState('all');
  const list = db.activity.filter((a) => kind === 'all' || a.kind === kind);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">سجل النشاط</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">كل العمليات على المنصة مرتبة بالأحدث.</p>
      </div>
      <Tabs tabs={[{ id: 'all', label: 'الكل' }, { id: 'auth', label: 'دخول' }, { id: 'content', label: 'محتوى' }, { id: 'money', label: 'مالي' }, { id: 'exam', label: 'امتحانات' }, { id: 'support', label: 'دعم' }, { id: 'system', label: 'نظام' }]} active={kind} onChange={setKind} />
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>التفاصيل</th><th>النوع</th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap text-ink/55">{fmtDateTime(a.at)}</td>
                <td className="font-semibold text-ink/80">{a.actorName}</td>
                <td className="text-ink/70">{a.action}</td>
                <td className="max-w-[320px] truncate text-ink/55">{a.detail}</td>
                <td><Badge tone={a.kind === 'money' ? 'gold' : a.kind === 'exam' ? 'ok' : 'neutral'}>{a.kind}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا نشاط في هذا التصنيف.</p>}
      </div>
    </div>
  );
}

export function SettingsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [form, setForm] = useState<Settings>(db.settings);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">إعدادات المنصة</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">اسم المنصة، الهوية اللونية، بيانات التواصل، وشريط الإعلان.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="اسم المنصة (عربي)"><Input value={form.platformName} onChange={(e) => set('platformName', e.target.value)} /></Field>
            <Field label="الاسم اللاتيني"><Input value={form.platformLatin} onChange={(e) => set('platformLatin', e.target.value)} dir="ltr" /></Field>
          </div>
          <Field label="الوصف المختصر"><Input value={form.tagline} onChange={(e) => set('tagline', e.target.value)} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="هاتف التواصل"><Input value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} dir="ltr" /></Field>
            <Field label="بريد التواصل"><Input value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} dir="ltr" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="اللون الأساسي"><Input type="color" value={form.primaryColor} onChange={(e) => set('primaryColor', e.target.value)} className="h-10 p-1" /></Field>
            <Field label="لون التمييز"><Input type="color" value={form.accentColor} onChange={(e) => set('accentColor', e.target.value)} className="h-10 p-1" /></Field>
          </div>
          <Field label="شريط الإعلان أعلى الموقع" hint="اتركه فارغاً لإخفائه"><Input value={form.announcement} onChange={(e) => set('announcement', e.target.value)} /></Field>
          <Field label="شكل الشعار">
            <Select value={form.logoMark} onChange={(e) => set('logoMark', e.target.value as Settings['logoMark'])}>
              <option value="atlas">أطلس</option><option value="compass">بوصلة</option><option value="globe">كرة أرضية</option><option value="pyramid">هرم</option>
            </Select>
          </Field>
          <Switch checked={form.assistantCanEditContent} onChange={(v) => set('assistantCanEditContent', v)} label="السماح للمساعدين بتعديل المحتوى" />
          <div className="flex gap-2 border-t border-line pt-3">
            <Button onClick={() => { saveSettings(form); toast('تم حفظ الإعدادات'); }}>حفظ الإعدادات</Button>
            <Button variant="ghost" onClick={() => setForm(db.settings)}>تراجع</Button>
          </div>
        </div>
        <div className="space-y-4">
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">معاينة</p>
            <div className="mt-3 rounded-xl border border-line p-4">
              <p className="font-display text-[18px] text-ink">{form.platformName}</p>
              <p className="text-[11px] tracking-widest text-muted" dir="ltr">{form.platformLatin}</p>
              <p className="mt-2 text-[12px] text-ink/65">{form.tagline}</p>
              <div className="mt-3 flex gap-2">
                <span className="h-6 w-6 rounded" style={{ background: form.primaryColor }} />
                <span className="h-6 w-6 rounded" style={{ background: form.accentColor }} />
              </div>
            </div>
          </div>
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">حالة النظام</p>
            <div className="mt-2 space-y-1.5 text-[12px] text-ink/65">
              <p>نسخة البيانات: {db.version}</p>
              <p>آخر تهيئة: {fmtDate(db.seededAt)}</p>
              <p>وضع العرض: <Badge tone="warn">تجريبي</Badge></p>
            </div>
            <div className="mt-3 flex justify-center"><Donut value={100} label="جاهز" tone="gold" /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
