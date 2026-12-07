import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { gradeName, levelInfo, myExams, streakDays, studentStats } from '@/lib/selectors';
import { ACHIEVEMENTS } from '@/data/extras';
import { fmtDate, fmtDateTime, timeAgo } from '@/lib/format';
import Icon, { type IconName } from '@/components/Icon';
import { HBar } from '@/components/charts';
import { Badge, Progress, Tabs, cn } from '@/components/ui';

export function AchievementsPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  if (!user) return null;
  const lvl = levelInfo(user.xp);
  const badges = db.badges.filter((b) => b.userId === user.id);
  const streak = streakDays(db, user.id);
  const stats = studentStats(db, user.id);
  const done = db.challengesDone.filter((c) => c.userId === user.id);

  const challengeProgress = (metric: string, target: number) => {
    if (metric === 'lectures') return Math.min(target, stats.completed);
    if (metric === 'exams') return Math.min(target, db.attempts.filter((a) => a.studentId === user.id && a.maxScore && a.score / a.maxScore >= 0.8).length);
    if (metric === 'streak') return Math.min(target, streak);
    return Math.min(target, Math.floor(user.xp / 100));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">الإنجازات والتحفيز</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">نقاط XP ومستويات وإنجازات وتحديات أسبوعية — كل نشاط تعليمي يضيف نقاطاً.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] text-muted">مستواك الحالي</p>
              <p className="mt-1 font-display text-2xl text-ink">{lvl.title} — المستوى {lvl.level}</p>
            </div>
            <div className="text-end">
              <p className="font-display text-2xl text-gold-deep">{user.xp}</p>
              <p className="text-[11px] text-muted">إجمالي XP</p>
            </div>
          </div>
          <div className="mt-4"><Progress value={lvl.percent} /></div>
          <p className="mt-1.5 text-[11.5px] text-muted">{lvl.next - user.xp} نقطة للمستوى التالي</p>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div><p className="font-display text-xl text-ink">{badges.length}</p><p className="text-[10.5px] text-muted">إنجاز</p></div>
            <div><p className="font-display text-xl text-ink">{streak}</p><p className="text-[10.5px] text-muted">يوم متتابع</p></div>
            <div><p className="font-display text-xl text-ink">{stats.completed}</p><p className="text-[10.5px] text-muted">محاضرة مكتملة</p></div>
          </div>
        </div>

        <div className="card p-5">
          <p className="font-display text-[16px] text-ink">التحديات الأسبوعية</p>
          <div className="mt-3 space-y-3">
            {db.challenges.map((c) => {
              const p = challengeProgress(c.metric, c.target);
              const isDone = p >= c.target;
              return (
                <div key={c.id}>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-ink/80">{c.title}</span>
                    <Badge tone={isDone ? 'ok' : 'neutral'}>{isDone ? `+${c.reward} XP` : `${p}/${c.target}`}</Badge>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-muted">{c.description} · ينتهي {fmtDate(c.endsAt)}</p>
                  <div className="mt-1.5"><Progress value={(p / c.target) * 100} tone={isDone ? 'ok' : 'gold'} /></div>
                </div>
              );
            })}
            {done.length > 0 && <p className="text-[11px] text-ok">أكملت {done.length} تحدي هذا الشهر.</p>}
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-display text-[17px] text-ink">الإنجازات</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const has = badges.find((b) => b.achievementId === a.id);
            return (
              <div key={a.id} className={cn('card p-4', !has && 'opacity-60')}>
                <div className="flex items-center justify-between">
                  <span className={cn('grid h-10 w-10 place-items-center rounded-xl', has ? 'bg-gold/15 text-gold-deep' : 'bg-sand text-ink/30')}>
                    <Icon name="trophy" className="h-5 w-5" />
                  </span>
                  <Badge tone={has ? 'ok' : 'neutral'}>{has ? 'مُحقَّق' : `+${a.xp} XP`}</Badge>
                </div>
                <p className="mt-2.5 text-[13px] font-bold text-ink">{a.title}</p>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">{a.description}</p>
                {has && <p className="mt-1.5 text-[10px] text-ok">حصلت عليه {fmtDate(has.at)}</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card p-5">
        <p className="font-display text-[16px] text-ink">تحليل نقاط القوة والضعف</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-[11.5px] font-semibold text-ok">الأقوى</p>
            {stats.strong.slice(0, 4).map((t) => <HBar key={t.topic} label={t.topic} value={t.percent} />)}
            {!stats.strong.length && <p className="text-[11.5px] text-muted">تحتاج مزيداً من الامتحانات لتحليل دقيق.</p>}
          </div>
          <div className="space-y-2">
            <p className="text-[11.5px] font-semibold text-warn">تحتاج مراجعة</p>
            {stats.weak.slice(0, 4).map((t) => <HBar key={t.topic} label={t.topic} value={t.percent} />)}
            {!stats.weak.length && <p className="text-[11.5px] text-muted">لا نقاط ضعف واضحة حتى الآن.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LeaderboardPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [scope, setScope] = useState('all');
  const students = db.users.filter((u) => u.role === 'student' && (scope === 'all' || u.gradeId === scope))
    .sort((a, b) => b.xp - a.xp);
  const myRank = students.findIndex((s) => s.id === user?.id) + 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">لوحة الأوائل</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">ترتيب تجريبي حسب نقاط XP. {myRank > 0 && <>ترتيبك الحالي: <strong className="text-gold-deep">#{myRank}</strong></>}</p>
        </div>
        <select value={scope} onChange={(e) => setScope(e.target.value)} className="input w-auto">
          <option value="all">كل الصفوف</option>
          {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {students.slice(0, 3).map((s, i) => (
          <div key={s.id} className={cn('card p-4 text-center', i === 0 && 'border-gold/50')}>
            <p className="font-display text-2xl text-gold-deep">#{i + 1}</p>
            <p className="mt-1 text-[13px] font-bold text-ink">{s.name}</p>
            <p className="text-[11px] text-muted">{gradeName(db, s.gradeId)}</p>
            <p className="mt-2 font-display text-xl text-ink">{s.xp} XP</p>
          </div>
        ))}
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>#</th><th>الطالب</th><th>الصف</th><th>XP</th><th>المستوى</th><th>الإنجازات</th></tr></thead>
          <tbody>
            {students.map((s, i) => (
              <tr key={s.id} className={cn(s.id === user?.id && 'bg-gold/5')}>
                <td className="font-bold text-ink/50">{i + 1}</td>
                <td className="font-semibold text-ink/80">{s.name}{s.id === user?.id && <span className="ms-1.5 text-[10px] text-gold-deep">(أنت)</span>}</td>
                <td className="text-ink/60">{gradeName(db, s.gradeId)}</td>
                <td className="font-display text-[15px]">{s.xp}</td>
                <td><Badge>{levelInfo(s.xp).level}</Badge></td>
                <td className="text-ink/60">{db.badges.filter((b) => b.userId === s.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">الترتيب تجريبي ويُحسب من نقاط XP داخل هذه النسخة، وليس تقييماً رسمياً.</p>
    </div>
  );
}

const EXAM_SLOTS = ['2026-12-11T20:00:00.000Z', '2026-12-14T19:00:00.000Z', '2026-12-18T20:00:00.000Z', '2026-12-21T19:00:00.000Z'];

export function CalendarPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [month, setMonth] = useState(new Date('2026-12-01T00:00:00'));
  if (!user) return null;
  const exams = myExams(db, user.id);
  const events = useMemo(() => {
    const list: { date: Date; title: string; kind: 'exam' | 'lecture' | 'center' | 'homework'; detail: string }[] = [];
    exams.slice(0, EXAM_SLOTS.length).forEach((e, i) => list.push({ date: new Date(EXAM_SLOTS[i]), title: e.title, kind: 'exam', detail: `${e.durationMin} دقيقة · ${e.subject}` }));
    db.homeworks.filter((h) => h.studentId === user.id && !h.submittedAt).forEach((h) => {
      const l = db.lectures.find((x) => x.id === h.lectureId);
      if (l?.homework) list.push({ date: new Date(l.homework.dueAt), title: `تسليم واجب: ${l.title}`, kind: 'homework', detail: 'واجب محاضرة' });
    });
    db.groups.filter((g) => g.gradeId === user.gradeId).forEach((g) => {
      g.slots.forEach((s) => {
        const dayMap: Record<string, number> = { السبت: 6, الأحد: 0, الاثنين: 1, الثلاثاء: 2, الأربعاء: 3, الخميس: 4, الجمعة: 5 };
        for (let d = 1; d <= 28; d++) {
          const date = new Date(2026, 11, d);
          if (date.getDay() === dayMap[s.day]) list.push({ date, title: `سنتر: ${g.name}`, kind: 'center', detail: `${s.time} · ${g.room}` });
        }
      });
    });
    return list.sort((a, b) => +a.date - +b.date);
  }, [db, exams, user.id, user.gradeId]);

  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1);
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const startPad = first.getDay();
  const cells: (Date | null)[] = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, m, i + 1))];
  const monthName = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(first);
  const eventsOn = (d: Date) => events.filter((e) => e.date.toDateString() === d.toDateString());

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">التقويم الدراسي</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">مواعيد الامتحانات والواجبات وحصص السنتر في مكان واحد. (مواعيد الامتحانات المعروضة تجريبية.)</p>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="font-display text-[16px] text-ink">{monthName}</p>
          <div className="flex gap-1">
            <button className="btn-ghost btn-sm" onClick={() => setMonth(new Date(year, m - 1, 1))}><Icon name="right" className="h-4 w-4" /></button>
            <button className="btn-ghost btn-sm" onClick={() => setMonth(new Date(2026, 11, 1))}>اليوم</button>
            <button className="btn-ghost btn-sm" onClick={() => setMonth(new Date(year, m + 1, 1))}><Icon name="left" className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b border-line bg-sand/40 text-center text-[10.5px] font-bold text-ink/60">
          {['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => (
            <div key={i} className={cn('min-h-[92px] border-b border-e border-line p-1.5', !d && 'bg-sand/20')}>
              {d && (
                <>
                  <p className={cn('text-[11px] font-bold', d.toDateString() === new Date().toDateString() ? 'text-gold-deep' : 'text-ink/50')}>{d.getDate()}</p>
                  <div className="mt-1 space-y-1">
                    {eventsOn(d).slice(0, 2).map((e, j) => (
                      <p key={j} className={cn('truncate rounded px-1 py-0.5 text-[9.5px] font-semibold',
                        e.kind === 'exam' ? 'bg-danger/10 text-danger' : e.kind === 'homework' ? 'bg-warn/10 text-warn' : 'bg-navy/10 text-navy dark:bg-gold/10 dark:text-gold')}>
                        {e.title}
                      </p>
                    ))}
                    {eventsOn(d).length > 2 && <p className="text-[9px] text-muted">+{eventsOn(d).length - 2}</p>}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <p className="font-display text-[16px] text-ink">القادم</p>
        <div className="mt-3 space-y-2">
          {events.filter((e) => e.date >= new Date()).slice(0, 6).map((e, i) => (
            <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ink">{e.title}</p>
                <p className="text-[10.5px] text-muted">{e.detail}</p>
              </div>
              <span className="shrink-0 text-[11px] text-ink/60">{fmtDateTime(e.date.toISOString())}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const KIND_LABEL: Record<string, { label: string; icon: IconName; tone: 'gold' | 'ok' | 'warn' | 'neutral' | 'navy' }> = {
  auth: { label: 'دخول', icon: 'user', tone: 'neutral' },
  content: { label: 'محتوى', icon: 'video', tone: 'navy' },
  money: { label: 'مالي', icon: 'money', tone: 'gold' },
  exam: { label: 'امتحان', icon: 'exam', tone: 'ok' },
  support: { label: 'دعم', icon: 'support', tone: 'warn' },
  system: { label: 'نظام', icon: 'settings', tone: 'neutral' },
};

export function ActivityPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const [kind, setKind] = useState('all');
  if (!user) return null;
  const items = db.activity.filter((a) => a.actorId === user.id && (kind === 'all' || a.kind === kind));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">سجل النشاط</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">كل ما فعلته على المنصة مسجل هنا.</p>
      </div>
      <Tabs tabs={[{ id: 'all', label: 'الكل' }, ...Object.entries(KIND_LABEL).map(([id, v]) => ({ id, label: v.label }))]} active={kind} onChange={setKind} />
      <div className="card divide-y divide-line">
        {items.map((a) => {
          const k = KIND_LABEL[a.kind] ?? KIND_LABEL.system;
          return (
            <div key={a.id} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sand text-ink/60"><Icon name={k.icon} className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-ink/85">{a.action} — <span className="text-ink/60">{a.detail}</span></p>
                <p className="text-[10.5px] text-muted">{timeAgo(a.at)} · {fmtDateTime(a.at)}</p>
              </div>
              <Badge tone={k.tone}>{k.label}</Badge>
            </div>
          );
        })}
        {!items.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا نشاط في هذا التصنيف.</p>}
      </div>
      <p className="text-[11px] text-muted">لعرض صفحة الحساب والاشتراكات: <Link to="/app/profile" className="text-gold-deep underline">الملف الشخصي</Link></p>
    </div>
  );
}
