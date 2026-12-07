import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import {
  courseOf, examStatus, gradeName, lecturesOf, levelInfo, myExams, nextLecture, studentStats, streakDays, subsOf, visibleNotifications, walletBalance,
} from '@/lib/selectors';
import { fmtDate, fmtMinutes, fmtMoney, timeAgo } from '@/lib/format';
import { ACHIEVEMENTS } from '@/data/extras';
import { CoverArt } from '@/components/art';
import Icon from '@/components/Icon';
import { HBar, Donut } from '@/components/charts';
import { Badge, Progress, cn } from '@/components/ui';

export default function StudentDashboard() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  if (!user) return null;
  const next = nextLecture(db, user.id);
  const stats = studentStats(db, user.id);
  const lvl = levelInfo(user.xp);
  const streak = streakDays(db, user.id);
  const subs = subsOf(db, user.id).filter((s) => new Date(s.endAt) > new Date());
  const myCourseIds = [...new Set(subs.flatMap((s) => (s.kind === 'course' && s.targetId ? [s.targetId] : db.courses.map((c) => c.id))))];
  const courses = myCourseIds.map((id) => courseOf(db, id)).filter(Boolean).slice(0, 4);
  const exams = myExams(db, user.id).slice(0, 4);
  const pendingHw = db.homeworks.filter((h) => h.studentId === user.id && !h.submittedAt);
  const notifs = visibleNotifications(db, user.id).slice(0, 4);
  const attempts = db.attempts.filter((a) => a.studentId === user.id && a.status === 'submitted').slice(0, 4);
  const badges = db.badges.filter((b) => b.userId === user.id);
  const wallet = walletBalance(db, user.id);
  const activity = db.activity.filter((a) => a.actorId === user.id).slice(0, 5);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-muted">{new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</p>
          <h1 className="mt-1 font-display text-[24px] text-ink">أهلاً {user.name.split(' ')[0]}</h1>
          <p className="mt-0.5 text-[12.5px] text-ink/55">{gradeName(db, user.gradeId)} · المستوى {lvl.level} — {lvl.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/atlas" className="btn-outline btn-sm"><Icon name="map" className="h-4 w-4" /> الأطلس</Link>
          <Link to="/app/exams" className="btn-primary btn-sm"><Icon name="exam" className="h-4 w-4" /> امتحان جديد</Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {next ? (
          <div className="card overflow-hidden">
            <div className="grid sm:grid-cols-[0.8fr_1.2fr]">
              <div className="relative min-h-[140px]"><CoverArt name={next.course.cover} className="h-full w-full" /></div>
              <div className="p-5">
                <p className="eyebrow">استكمال آخر محاضرة</p>
                <h2 className="mt-1.5 font-display text-[19px] leading-7 text-ink">{next.lecture.title}</h2>
                <p className="mt-1 text-[12px] text-ink/55">{next.course.title}</p>
                <div className="mt-3">
                  <Progress value={(() => {
                    const p = db.progress.find((x) => x.studentId === user.id && x.lectureId === next.lecture.id);
                    return p ? Math.round((p.positionSec / next.lecture.durationSec) * 100) : 0;
                  })()} />
                  <p className="mt-1.5 text-[11px] text-muted">{fmtMinutes(next.lecture.durationSec)} · محاضرة {next.lecture.order} من {lecturesOf(db, next.course.id).length}</p>
                </div>
                <Link to={`/app/lecture/${next.lecture.id}`} className="btn-primary mt-4">
                  <Icon name="play" className="h-4 w-4" /> استكمل المشاهدة
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="card flex flex-col items-start justify-center gap-3 p-6">
            <p className="eyebrow">ابدأ الآن</p>
            <h2 className="font-display text-[19px] text-ink">لا توجد محاضرة قيد الاستكمال</h2>
            <p className="text-[12.5px] text-ink/60">اختر كورساً من كورساتك وابدأ أول محاضرة.</p>
            <Link to="/app/courses" className="btn-primary btn-sm">كورساتي</Link>
          </div>
        )}

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold text-ink/60">نقاط الخبرة</p>
            <Badge tone="gold">المستوى {lvl.level}</Badge>
          </div>
          <p className="mt-2 font-display text-3xl text-ink">{user.xp} <span className="text-base text-muted">XP</span></p>
          <div className="mt-2"><Progress value={lvl.percent} /></div>
          <p className="mt-1.5 text-[11px] text-muted">{lvl.next - user.xp} نقطة للمستوى {lvl.level + 1} — «{lvl.title}»</p>
          <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
            <span className="flex items-center gap-1.5 text-[12px] text-ink/70"><Icon name="flame" className="h-4 w-4 text-warn" /> {streak} يوم متتابع</span>
            <span className="flex items-center gap-1.5 text-[12px] text-ink/70"><Icon name="trophy" className="h-4 w-4 text-gold" /> {badges.length} إنجاز</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'كورساتي', value: myCourseIds.length, icon: 'book' as const, to: '/app/courses' },
          { label: 'متوسط الدرجات', value: `${stats.avg}%`, icon: 'chart' as const, to: '/app/exams' },
          { label: 'محاضرات مكتملة', value: stats.completed, icon: 'video' as const, to: '/app/activity' },
          { label: 'رصيد المحفظة', value: fmtMoney(wallet), icon: 'money' as const, to: '/app/wallet' },
          { label: 'اشتراكات سارية', value: subs.length, icon: 'shield' as const, to: '/app/subscriptions' },
        ].map((s) => (
          <Link key={s.label} to={s.to} className="card p-4 transition-colors hover:border-gold/50">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-gold-deep"><Icon name={s.icon} className="h-4 w-4" /></span>
            <p className="mt-2 font-display text-xl text-ink">{s.value}</p>
            <p className="text-[11px] text-muted">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] text-ink">كورساتي</h2>
            <Link to="/app/courses" className="text-[11.5px] font-semibold text-gold-deep hover:underline">الكل</Link>
          </div>
          <div className="space-y-3">
            {courses.map((c) => {
              if (!c) return null;
              const lec = lecturesOf(db, c.id);
              const done = lec.filter((l) => db.progress.some((p) => p.studentId === user.id && p.lectureId === l.id && p.completed)).length;
              const pct = lec.length ? Math.round((done / lec.length) * 100) : 0;
              return (
                <Link key={c.id} to={`/app/courses`} className="flex items-center gap-3 rounded-xl border border-line p-2.5 hover:border-gold/50">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg"><CoverArt name={c.cover} className="h-full w-full" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{c.title}</p>
                    <div className="mt-1.5"><Progress value={pct} /></div>
                    <p className="mt-1 text-[10.5px] text-muted">{done}/{lec.length} محاضرة · {pct}%</p>
                  </div>
                </Link>
              );
            })}
            {!courses.length && <p className="text-[12px] text-muted">لا كورسات بعد. <Link to="/app/store" className="text-gold-deep underline">اشترك في كورس</Link></p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] text-ink">الامتحانات القادمة</h2>
            <Link to="/app/exams" className="text-[11.5px] font-semibold text-gold-deep hover:underline">الكل</Link>
          </div>
          <div className="space-y-2">
            {exams.map((e) => {
              const st = examStatus(db, e, user.id);
              return (
                <Link key={e.id} to={`/app/exam/${e.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5 hover:border-gold/50">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{e.title}</p>
                    <p className="text-[10.5px] text-muted">{e.durationMin} دقيقة · {e.questionIds.length} سؤال · {e.subject}</p>
                  </div>
                  <Badge tone={st.passed ? 'ok' : st.attempts ? 'warn' : 'neutral'}>
                    {st.passed ? `أفضل ${st.best}%` : st.attempts ? `${st.best}%` : 'لم يبدأ'}
                  </Badge>
                </Link>
              );
            })}
          </div>
          {pendingHw.length > 0 && (
            <div className="mt-4 rounded-xl border border-warn/30 bg-warn/5 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-warn"><Icon name="edit" className="h-4 w-4" /> واجبات مطلوبة ({pendingHw.length})</p>
              {pendingHw.slice(0, 2).map((h) => {
                const l = db.lectures.find((x) => x.id === h.lectureId);
                return (
                  <Link key={h.id} to={`/app/lecture/${h.lectureId}`} className="mt-1.5 block truncate text-[11.5px] text-ink/70 hover:text-gold">
                    • {l?.title}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-display text-[16px] text-ink">تحليل مستواك</h2>
          <div className="mt-3 flex items-center gap-4">
            <Donut value={stats.avg} label="المتوسط" />
            <div className="flex-1 space-y-2">
              {stats.topics.slice(0, 3).map((t) => <HBar key={t.topic} label={t.topic} value={t.percent} />)}
              {!stats.topics.length && <p className="text-[12px] text-muted">ابدأ امتحاناً ليظهر التحليل.</p>}
            </div>
          </div>
          {stats.weak.length > 0 && (
            <p className="mt-3 rounded-lg bg-warn/10 px-3 py-2 text-[11.5px] leading-6 text-warn">
              نقاط تحتاج مراجعة: {stats.weak.slice(0, 2).map((w) => w.topic).join('، ')}
            </p>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] text-ink">آخر الدرجات</h2>
            <Link to="/app/exams" className="text-[11.5px] font-semibold text-gold-deep hover:underline">السجل</Link>
          </div>
          <div className="space-y-2">
            {attempts.map((a) => {
              const e = db.exams.find((x) => x.id === a.examId);
              const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
              return (
                <Link key={a.id} to={`/app/result/${a.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 hover:border-gold/50">
                  <span className="min-w-0 truncate text-[12px] text-ink/75">{e?.title}</span>
                  <span className={cn('shrink-0 font-display text-[15px]', pct >= 70 ? 'text-ok' : 'text-warn')}>{pct}%</span>
                </Link>
              );
            })}
            {!attempts.length && <p className="text-[12px] text-muted">لا امتحانات مسلَّمة بعد.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] text-ink">الإشعارات</h2>
            <Link to="/app/notifications" className="text-[11.5px] font-semibold text-gold-deep hover:underline">الكل</Link>
          </div>
          <div className="space-y-2">
            {notifs.map((n) => (
              <div key={n.id} className="rounded-lg border border-line px-3 py-2">
                <p className="text-[12px] font-semibold text-ink">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-ink/60">{n.body}</p>
                <p className="mt-1 text-[10px] text-muted">{timeAgo(n.createdAt)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <h2 className="font-display text-[16px] text-ink">سجل النشاط</h2>
          <ul className="mt-3 space-y-2.5">
            {activity.map((a) => (
              <li key={a.id} className="flex items-start gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                <div className="min-w-0">
                  <p className="text-[12.5px] text-ink/80">{a.action} — <span className="text-ink/60">{a.detail}</span></p>
                  <p className="text-[10.5px] text-muted">{timeAgo(a.at)}</p>
                </div>
              </li>
            ))}
            {!activity.length && <p className="text-[12px] text-muted">لا نشاط بعد.</p>}
          </ul>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] text-ink">إنجازاتي</h2>
            <Link to="/app/achievements" className="text-[11.5px] font-semibold text-gold-deep hover:underline">الكل</Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {ACHIEVEMENTS.slice(0, 8).map((a) => {
              const has = badges.some((b) => b.achievementId === a.id);
              return (
                <div key={a.id} title={`${a.title} — ${a.description}`}
                  className={cn('grid aspect-square place-items-center rounded-xl border text-center', has ? 'border-gold/40 bg-gold/10 text-gold-deep' : 'border-line bg-sand/40 text-ink/25')}>
                  <Icon name="trophy" className="h-5 w-5" />
                </div>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl bg-sand/60 p-3">
            <p className="text-[11.5px] font-semibold text-ink/70">الاشتراك الحالي</p>
            <p className="mt-1 text-[12px] text-ink/70">{subs[0]?.label ?? 'لا اشتراك'}</p>
            <p className="mt-0.5 text-[10.5px] text-muted">ينتهي {subs[0] ? fmtDate(subs[0].endAt) : '—'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
