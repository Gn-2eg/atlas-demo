import { useMemo, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { teacherStats } from '@/lib/selectors';
import { fmtDate, fmtMoney, timeAgo } from '@/lib/format';
import { Sparkline } from '@/components/charts';
import Icon from '@/components/Icon';
import { Badge, Stat, cn } from '@/components/ui';

export default function TeacherDashboard() {
  const db = useSyncExternalStore(subscribe, getDB);
  const s = teacherStats(db);

  const daily = useMemo(() => {
    const days: { label: string; total: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toDateString();
      const total = db.transactions.filter((t) => t.status === 'paid' && new Date(t.createdAt).toDateString() === key).reduce((a, b) => a + b.total, 0);
      days.push({ label: new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' }).format(d), total });
    }
    return days;
  }, [db.transactions]);

  const topCourses = useMemo(() => db.courses
    .map((c) => {
      const subs = db.subscriptions.filter((x) => x.kind === 'course' && x.targetId === c.id);
      return { course: c, count: subs.length, revenue: subs.reduce((a, b) => a + b.price, 0) };
    })
    .sort((a, b) => b.revenue - a.revenue).slice(0, 5), [db.courses, db.subscriptions]);

  const pendingHomework = db.homeworks.filter((h) => h.submittedAt && h.grade === null);
  const openTickets = db.tickets.filter((t) => t.status !== 'closed');
  const drafts = db.courses.filter((c) => !c.published).length + db.exams.filter((e) => !e.published).length;
  const last7 = daily.slice(-7).reduce((a, b) => a + b.total, 0);
  const prev7 = daily.slice(0, 7).reduce((a, b) => a + b.total, 0);
  const delta = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">لوحة المدرس</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">نظرة شاملة على الطلاب والإيرادات والمحتوى — بيانات تجريبية.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/teacher/courses" className="btn-outline btn-sm">إدارة الكورسات</Link>
          <Link to="/teacher/announcements" className="btn-primary btn-sm">إعلان جديد</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="الطلاب المسجلون" value={s.students} icon="users" hint={`${s.subs} اشتراك نشط`} />
        <Stat label="إجمالي الإيرادات" value={fmtMoney(s.revenue)} icon="money" tone="gold" hint="معاملات تجريبية" />
        <Stat label="امتحانات مُسلَّمة" value={s.attempts} icon="exam" hint={`متوسط ${s.avg}%`} />
        <Stat label="محاضرات مكتملة" value={s.watched} icon="video" hint="مشاهدة كاملة" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-display text-[16px] text-ink">الإيرادات — آخر ١٤ يوم</p>
              <p className="mt-1 text-[12px] text-ink/60">الأسبوع الأخير: <strong className="text-ink">{fmtMoney(last7)}</strong></p>
            </div>
            <Badge tone={delta >= 0 ? 'ok' : 'danger'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%</Badge>
          </div>
          <div className="mt-4"><Sparkline points={daily.map((d) => d.total)} className="h-24 w-full" /></div>
          <div className="mt-2 flex justify-between text-[9.5px] text-muted">
            {daily.filter((_, i) => i % 3 === 0).map((d) => <span key={d.label}>{d.label}</span>)}
          </div>
        </div>

        <div className="card p-5">
          <p className="font-display text-[16px] text-ink">يحتاج انتباهك</p>
          <div className="mt-3 space-y-2">
            <Link to="/teacher/students" className="flex items-center justify-between rounded-lg border border-line px-3 py-2 hover:border-gold/40">
              <span className="flex items-center gap-2 text-[12.5px] text-ink/75"><Icon name="file" className="h-4 w-4 text-gold-deep" /> واجبات تحتاج تصحيح</span>
              <Badge tone={pendingHomework.length ? 'warn' : 'neutral'}>{pendingHomework.length}</Badge>
            </Link>
            <Link to="/teacher/support" className="flex items-center justify-between rounded-lg border border-line px-3 py-2 hover:border-gold/40">
              <span className="flex items-center gap-2 text-[12.5px] text-ink/75"><Icon name="support" className="h-4 w-4 text-gold-deep" /> تذاكر دعم مفتوحة</span>
              <Badge tone={openTickets.length ? 'warn' : 'neutral'}>{openTickets.length}</Badge>
            </Link>
            <Link to="/teacher/courses" className="flex items-center justify-between rounded-lg border border-line px-3 py-2 hover:border-gold/40">
              <span className="flex items-center gap-2 text-[12.5px] text-ink/75"><Icon name="eye" className="h-4 w-4 text-gold-deep" /> محتوى غير منشور</span>
              <Badge tone={drafts ? 'warn' : 'neutral'}>{drafts}</Badge>
            </Link>
            <Link to="/teacher/center" className="flex items-center justify-between rounded-lg border border-line px-3 py-2 hover:border-gold/40">
              <span className="flex items-center gap-2 text-[12.5px] text-ink/75"><Icon name="qr" className="h-4 w-4 text-gold-deep" /> حضور السنتر</span>
              <Badge>تحضير</Badge>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[16px] text-ink">أفضل الكورسات</p>
            <Link to="/teacher/reports" className="text-[11.5px] text-gold-deep hover:underline">التقارير</Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {topCourses.map(({ course, count, revenue }) => (
              <div key={course.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{course.title}</p>
                  <p className="text-[10.5px] text-muted">{count} مشترك · {fmtMoney(course.price)}</p>
                </div>
                <span className="shrink-0 font-display text-[14px] text-ink">{fmtMoney(revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[16px] text-ink">آخر النشاط</p>
            <Link to="/teacher/activity" className="text-[11.5px] text-gold-deep hover:underline">الكل</Link>
          </div>
          <div className="mt-3 space-y-2">
            {db.activity.slice(0, 6).map((a) => (
              <div key={a.id} className={cn('flex items-start gap-2 border-s-2 ps-2.5', a.kind === 'money' ? 'border-gold' : a.kind === 'exam' ? 'border-ok' : 'border-line')}>
                <div className="min-w-0">
                  <p className="truncate text-[12px] text-ink/80">{a.actorName}: {a.action}</p>
                  <p className="truncate text-[10.5px] text-muted">{a.detail} · {timeAgo(a.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-muted">آخر تحديث للبيانات التجريبية: {fmtDate(db.seededAt)} — كل الأرقام محسوبة من بيانات هذه النسخة.</p>
    </div>
  );
}
