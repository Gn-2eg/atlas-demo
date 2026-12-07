import { Link } from 'react-router-dom';
import type { Course } from '@/data/types';
import { useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { courseProgress, hasCourseAccess, lecturesOf } from '@/lib/selectors';
import { fmtMoney, fmtMinutes } from '@/lib/format';
import { CoverArt } from './art';
import Icon from './Icon';
import { Badge, cn } from './ui';

export default function CourseCard({ course, compact = false }: { course: Course; compact?: boolean }) {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const lectures = lecturesOf(db, course.id);
  const minutes = lectures.reduce((a, b) => a + b.durationSec, 0);
  const owned = user ? hasCourseAccess(db, user.id, course.id) : false;
  const progress = courseProgress(db, user?.id, course.id);
  const grade = db.grades.find((g) => g.id === course.gradeId);
  const href = owned && user?.role === 'student' ? `/app/courses` : `/courses/${course.id}`;

  return (
    <Link to={href} className="group card flex flex-col overflow-hidden transition-all duration-300 ease-soft hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <CoverArt name={course.cover} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-md bg-navy-deep/70 px-2 py-1 text-[10px] font-bold text-white/90 backdrop-blur">{grade?.name}</span>
          {course.kind !== 'course' && (
            <span className="rounded-md bg-gold px-2 py-1 text-[10px] font-bold text-navy-deep">
              {course.kind === 'revision' ? 'مراجعة نهائية' : 'امتحانات'}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-[17px] leading-7 text-ink group-hover:text-gold-deep">{course.title}</h3>
        {!compact && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-6 text-ink/60">{course.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
          <span className="flex items-center gap-1"><Icon name="video" className="h-3.5 w-3.5" /> {lectures.length} محاضرة</span>
          <span className="flex items-center gap-1"><Icon name="clock" className="h-3.5 w-3.5" /> {fmtMinutes(minutes)}</span>
          {lectures.some((l) => l.free) && <span className="flex items-center gap-1 text-ok"><Icon name="play" className="h-3.5 w-3.5" /> محاضرة مجانية</span>}
        </div>
        {owned ? (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink/70">
              <span>تقدمك</span><span>{progress.percent}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand">
              <div className="h-full rounded-full bg-ok" style={{ width: `${progress.percent}%` }} />
            </div>
          </div>
        ) : (
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-4">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-xl leading-none text-ink">{fmtMoney(course.price)}</span>
              {course.oldPrice && <span className="text-[11px] text-muted line-through">{fmtMoney(course.oldPrice)}</span>}
            </div>
            <span className={cn('text-[12px] font-bold text-gold-deep', 'group-hover:underline')}>التفاصيل</span>
          </div>
        )}
        {owned && <div className="mt-3"><Badge tone="ok">مشترك</Badge></div>}
      </div>
    </Link>
  );
}
