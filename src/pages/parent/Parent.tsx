import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { gradeName, studentStats, subsOf, myExams, examStatus, walletBalance } from '@/lib/selectors';
import { fmtDate, fmtDateTime, fmtMoney, timeAgo } from '@/lib/format';
import { HBar } from '@/components/charts';
import Icon from '@/components/Icon';
import { Badge, EmptyState, Progress, Stat, Tabs, cn } from '@/components/ui';

export default function ParentDashboard({ tab = 'overview' }: { tab?: string }) {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [active, setActive] = useState(tab);
  const children = (user?.childrenIds ?? []).map((id) => db.users.find((u) => u.id === id)).filter(Boolean);
  const child = children[0];
  if (!child) {
    return <EmptyState icon="users" title="لا يوجد طالب مرتبط" desc="هذا الحساب غير مرتبط بطالب في النسخة التجريبية." />;
  }
  const stats = studentStats(db, child.id);
  const subs = subsOf(db, child.id);
  const live = subs.filter((s) => new Date(s.endAt) > new Date() && s.active);
  const attempts = db.attempts.filter((a) => a.studentId === child.id && a.status === 'submitted');
  const exams = myExams(db, child.id);
  const nextExam = exams.find((e) => !examStatus(db, e, child.id).passed);
  const center = db.centerStudents.find((s) => s.platformUserId === child.id);
  const att = center ? db.attendance.filter((a) => a.groupId === center.groupId) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">متابعة ولي الأمر</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">متابعة مباشرة لمستوى {child.name} — {gradeName(db, child.gradeId)}.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 dark:bg-navy-soft/30">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold/15 font-display text-[14px] text-gold-deep">{child.name.slice(0, 1)}</span>
          <div>
            <p className="text-[12.5px] font-bold text-ink">{child.name}</p>
            <p className="text-[10.5px] text-muted">{gradeName(db, child.gradeId)} · {child.phone}</p>
          </div>
        </div>
      </div>

      <Tabs tabs={[{ id: 'overview', label: 'نظرة عامة' }, { id: 'reports', label: 'التقارير والدرجات' }, { id: 'attendance', label: 'الحضور والسنتر' }]}
        active={active} onChange={setActive} />

      {active === 'overview' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="متوسط الدرجات" value={`${stats.avg}%`} icon="chart" tone={stats.avg >= 70 ? 'ok' : stats.avg >= 50 ? 'gold' : 'warn'} hint={`${stats.attempts} امتحان`} />
            <Stat label="محاضرات مكتملة" value={stats.completed} icon="video" hint={`من ${db.lectures.length} محاضرة`} />
            <Stat label="الاشتراكات النشطة" value={live.length} icon="shield" hint={live.length ? live[0].label : 'لا اشتراك'} />
            <Stat label="نقاط XP" value={child.xp} icon="star" tone="gold" hint={`رصيد المحفظة ${fmtMoney(walletBalance(db, child.id))}`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <p className="font-display text-[16px] text-ink">أهم ما يحتاج متابعة</p>
              <div className="mt-3 space-y-2.5">
                {stats.weak.length ? stats.weak.slice(0, 3).map((t) => (
                  <div key={t.topic}>
                    <HBar label={t.topic} value={t.percent} />
                    <p className="mt-0.5 text-[10.5px] text-muted">يحتاج مراجعة — {t.total} سؤالاً في الامتحانات</p>
                  </div>
                )) : <p className="text-[12px] text-ink/60">لا توجد نقاط ضعف واضحة. {stats.attempts === 0 && 'لم يؤدِّ أي امتحان بعد.'}</p>}
              </div>
              {nextExam && (
                <div className="mt-4 rounded-lg border border-line bg-sand/40 p-3">
                  <p className="text-[11px] text-muted">الامتحان القادم</p>
                  <p className="mt-0.5 text-[12.5px] font-bold text-ink">{nextExam.title}</p>
                  <p className="text-[11px] text-ink/60">{nextExam.subject} · {nextExam.durationMin} دقيقة · النجاح {nextExam.passScore}%</p>
                </div>
              )}
            </div>

            <div className="card p-5">
              <p className="font-display text-[16px] text-ink">آخر النشاط</p>
              <div className="mt-3 space-y-2">
                {db.activity.filter((a) => a.actorId === child.id).slice(0, 6).map((a) => (
                  <div key={a.id} className="flex items-start gap-2 border-s-2 border-gold/40 ps-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] text-ink/80">{a.action}</p>
                      <p className="truncate text-[10.5px] text-muted">{a.detail} · {timeAgo(a.at)}</p>
                    </div>
                  </div>
                ))}
                {!db.activity.some((a) => a.actorId === child.id) && <p className="text-[12px] text-muted">لا نشاط مسجل بعد.</p>}
              </div>
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-[11.5px] font-bold text-ink/70">الاشتراكات</p>
                {live.map((s) => (
                  <div key={s.id} className="mt-1 flex items-center justify-between text-[11.5px]">
                    <span className="truncate text-ink/65">{s.label}</span>
                    <span className="text-muted">حتى {fmtDate(s.endAt)}</span>
                  </div>
                ))}
                {!live.length && <p className="mt-1 text-[11.5px] text-warn">لا اشتراك نشط — المحتوى المدفوع مقفول.</p>}
              </div>
            </div>
          </div>

          <div className="card p-5">
            <p className="font-display text-[16px] text-ink">تقدّم المنهج</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {db.courses.filter((c) => c.gradeId === child.gradeId).slice(0, 4).map((c) => {
                const lectures = db.lectures.filter((l) => l.courseId === c.id);
                const done = lectures.filter((l) => db.progress.some((p) => p.lectureId === l.id && p.studentId === child.id && p.completed)).length;
                const pct = lectures.length ? Math.round((done / lectures.length) * 100) : 0;
                return (
                  <div key={c.id} className="rounded-lg border border-line p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{c.title}</p>
                      <span className="shrink-0 text-[11px] text-muted">{done}/{lectures.length}</span>
                    </div>
                    <div className="mt-2"><Progress value={pct} tone={pct === 100 ? 'ok' : 'gold'} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {active === 'reports' && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="card p-4"><p className="text-[11.5px] text-muted">عدد الامتحانات المؤدّاة</p><p className="mt-1 font-display text-2xl text-ink">{stats.attempts}</p></div>
            <div className="card p-4"><p className="text-[11.5px] text-muted">أعلى نتيجة</p><p className="mt-1 font-display text-2xl text-ink">{attempts.length ? Math.max(...attempts.map((a) => (a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0))) : 0}%</p></div>
            <div className="card p-4"><p className="text-[11.5px] text-muted">المتوسط</p><p className="mt-1 font-display text-2xl text-ink">{stats.avg}%</p></div>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>الامتحان</th><th>المادة</th><th>الدرجة</th><th>النسبة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
              <tbody>
                {attempts.map((a) => {
                  const exam = db.exams.find((e) => e.id === a.examId);
                  const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
                  return (
                    <tr key={a.id}>
                      <td className="font-semibold text-ink/85">{exam?.title ?? 'امتحان'}</td>
                      <td className="text-ink/60">{exam?.subject}</td>
                      <td>{a.score} / {a.maxScore}</td>
                      <td><Badge tone={pct >= 60 ? 'ok' : 'danger'}>{pct}%</Badge></td>
                      <td>{exam && pct >= exam.passScore ? <Badge tone="ok">ناجح</Badge> : <Badge tone="warn">يحتاج مراجعة</Badge>}</td>
                      <td className="text-ink/55">{fmtDate(a.submittedAt ?? a.startedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!attempts.length && <div className="p-4"><EmptyState icon="exam" title="لا امتحانات بعد" desc="ستظهر نتائج الامتحانات هنا بعد أدائها." /></div>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <p className="font-display text-[15px] text-ok">نقاط القوة</p>
              <div className="mt-2 space-y-2">
                {stats.strong.slice(0, 4).map((t) => <HBar key={t.topic} label={t.topic} value={t.percent} />)}
                {!stats.strong.length && <p className="text-[12px] text-muted">تحتاج مزيداً من الامتحانات.</p>}
              </div>
            </div>
            <div className="card p-5">
              <p className="font-display text-[15px] text-warn">تحتاج مراجعة</p>
              <div className="mt-2 space-y-2">
                {stats.weak.slice(0, 4).map((t) => <HBar key={t.topic} label={t.topic} value={t.percent} />)}
                {!stats.weak.length && <p className="text-[12px] text-muted">لا نقاط ضعف واضحة.</p>}
              </div>
            </div>
          </div>
        </>
      )}

      {active === 'attendance' && (
        <>
          {center ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="card p-4"><p className="text-[11.5px] text-muted">مجموعة السنتر</p><p className="mt-1 font-display text-[16px] text-ink">{db.groups.find((g) => g.id === center.groupId)?.name}</p></div>
                <div className="card p-4"><p className="text-[11.5px] text-muted">مدفوع حتى</p><p className="mt-1 font-display text-[16px] text-ink">{fmtDate(center.paidUntil)}</p></div>
                <div className="card p-4"><p className="text-[11.5px] text-muted">حالة الدفع</p><p className="mt-1">{new Date(center.paidUntil) > new Date() ? <Badge tone="ok">منتظم</Badge> : <Badge tone="danger">متأخر</Badge>}</p></div>
              </div>
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>التاريخ</th><th>الحالة</th><th>المجموعة</th></tr></thead>
                  <tbody>
                    {att.slice(0, 12).map((a) => {
                      const entry = a.entries.find((e) => e.studentId === center.id);
                      return (
                        <tr key={a.id}>
                          <td className="text-ink/70">{fmtDate(a.date)}</td>
                          <td>{entry ? <Badge tone={entry.status === 'present' ? 'ok' : entry.status === 'late' ? 'warn' : 'danger'}>{entry.status === 'present' ? 'حاضر' : entry.status === 'late' ? 'متأخر' : 'غائب'}</Badge> : <span className="text-ink/40">—</span>}</td>
                          <td className="text-ink/55">{db.groups.find((g) => g.id === a.groupId)?.name}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!att.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا سجلات حضور بعد.</p>}
              </div>
              <p className="text-[11px] text-muted">سجلات الحضور تُسجَّل من لوحة السنتر. آخر تحديث: {att[0] ? fmtDateTime(att[0].date) : '—'}</p>
            </>
          ) : (
            <EmptyState icon="building" title="غير مرتبط بالسنتر" desc="هذا الطالب غير مسجل في مجموعات السنتر، لذا لا توجد سجلات حضور." action={<Link to="/app/courses" className="btn-outline btn-sm">كورسات المنصة</Link>} />
          )}

          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">ملاحظات ومتابعة</p>
            <div className="mt-2 space-y-1.5 text-[12px] text-ink/65">
              <p className={cn('flex items-center gap-2')}><Icon name="info" className="h-4 w-4 text-gold-deep" /> للتواصل مع المدرس استخدم صفحة الدعم من حساب الطالب.</p>
              <p className="flex items-center gap-2"><Icon name="shield" className="h-4 w-4 text-gold-deep" /> كل البيانات في هذه النسخة تجريبية ولا تُستخدم لأي تقييم رسمي.</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
