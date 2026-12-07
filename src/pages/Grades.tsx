import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { countLessons } from '@/data/curriculum';
import { fmtMinutes } from '@/lib/format';
import { lecturesOf } from '@/lib/selectors';
import CourseCard from '@/components/CourseCard';
import Icon from '@/components/Icon';
import { Badge, SectionHead, Tabs, cn } from '@/components/ui';
import { CoverArt } from '@/components/art';

export function GradesPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  return (
    <div className="container-page py-10">
      <SectionHead eyebrow="الصفوف الدراسية" title="منهج كامل من الأول الإعدادي إلى الثالث الثانوي"
        desc="اختر صفك لتجد الترمين، المواد، الوحدات والدروس، ثم الكورسات والمراجعات المرتبطة به." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {db.grades.map((g) => {
          const courses = db.courses.filter((c) => c.gradeId === g.id && c.published);
          const lessons = countLessons(g);
          return (
            <Link key={g.id} to={`/grades/${g.id}`} className="group card overflow-hidden">
              <div className="relative aspect-[16/7]"><CoverArt name={g.stage === 'prep' ? 'pyramids' : 'map'} className="h-full w-full" /></div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] text-ink group-hover:text-gold-deep">{g.name}</h3>
                  <Badge tone={g.stage === 'prep' ? 'neutral' : 'gold'}>{g.stage === 'prep' ? 'إعدادي' : 'ثانوي'}</Badge>
                </div>
                <p className="mt-1 text-[12.5px] text-ink/55">{g.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted">
                  <span className="flex items-center gap-1"><Icon name="book" className="h-3.5 w-3.5" /> {lessons} درساً</span>
                  <span className="flex items-center gap-1"><Icon name="video" className="h-3.5 w-3.5" /> {courses.length} كورس</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function GradeDetailPage() {
  const { gradeId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const grade = db.grades.find((g) => g.id === gradeId);
  const [term, setTerm] = useState<'t1' | 't2'>('t1');
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  if (!grade) return <div className="container-page py-20 text-center text-ink/60">الصف غير موجود.</div>;
  const courses = db.courses.filter((c) => c.gradeId === grade.id && c.published);
  const activeTerm = grade.terms.find((t) => t.id === term)!;

  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-8">
          <nav className="mb-3 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Link to="/grades" className="hover:text-gold">الصفوف</Link><Icon name="left" className="h-3 w-3" /><span className="text-ink/70">{grade.name}</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl text-ink">{grade.name}</h1>
              <p className="mt-1.5 max-w-xl text-[13.5px] leading-7 text-ink/60">{grade.tagline} — {countLessons(grade)} درساً موزعة على ترمين، مع كورسات ومراجعات نهائية وامتحانات شاملة.</p>
            </div>
            <div className="flex gap-2">
              <Link to="/courses" className="btn-outline btn-sm">كل الكورسات</Link>
              <Link to="/register" className="btn-primary btn-sm">سجّل في الصف</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-8">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <Tabs tabs={grade.terms.map((t) => ({ id: t.id, label: t.name }))} active={term} onChange={(v) => setTerm(v as 't1' | 't2')} />
            <div className="mt-5 space-y-5">
              {activeTerm.subjects.map((s) => (
                <div key={s.id} className="card overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-sand/40 px-4 py-3">
                    <div>
                      <p className="font-display text-[16px] text-ink">{s.name}</p>
                      {s.branch && <p className="text-[11.5px] text-muted">{s.branch}</p>}
                    </div>
                    <Badge>{s.units.length} وحدات</Badge>
                  </div>
                  <div className="divide-y divide-line">
                    {s.units.map((u) => (
                      <div key={u.id}>
                        <button onClick={() => setOpenUnit(openUnit === u.id ? null : u.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-sand/30" aria-expanded={openUnit === u.id}>
                          <span className="text-[13.5px] font-semibold text-ink">{u.title}</span>
                          <span className="flex items-center gap-2 text-[11px] text-muted">{u.lessons.length} دروس
                            <Icon name="chevron" className={cn('h-4 w-4 transition-transform', openUnit === u.id && 'rotate-180')} /></span>
                        </button>
                        {openUnit === u.id && (
                          <ol className="space-y-1 px-4 pb-3">
                            {u.lessons.map((l, i) => (
                              <li key={l.id} className="flex items-start gap-2 rounded-lg bg-sand/30 px-3 py-2 text-[12.5px] text-ink/70">
                                <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full bg-surface text-[10px] font-bold text-ink/50">{i + 1}</span>
                                {l.title}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <aside className="space-y-4">
            <div className="card p-4">
              <p className="font-display text-[15px] text-ink">ملخص الصف</p>
              <dl className="mt-3 space-y-2 text-[12.5px]">
                {[
                  ['الترمين', 'الأول والثاني'],
                  ['المواد', activeTerm.subjects.map((s) => s.name).join('، ')],
                  ['الوحدات', String(activeTerm.subjects.reduce((a, s) => a + s.units.length, 0))],
                  ['الكورسات', `${courses.length} كورس`],
                  ['الامتحانات', `${db.exams.filter((e) => e.gradeId === grade.id).length} امتحان`],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-3 border-b border-line/70 pb-2 last:border-0">
                    <dt className="text-ink/50">{k}</dt><dd className="text-end font-semibold text-ink/80">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="card p-4">
              <p className="font-display text-[15px] text-ink">كورسات هذا الصف</p>
              <div className="mt-3 space-y-2">
                {courses.slice(0, 4).map((c) => (
                  <Link key={c.id} to={`/courses/${c.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-[12.5px] hover:border-gold/60">
                    <span className="truncate text-ink/80">{c.title}</span>
                    <span className="shrink-0 text-[11px] text-muted">{fmtMinutes(lecturesOf(db, c.id).reduce((a, b) => a + b.durationSec, 0))}</span>
                  </Link>
                ))}
                {!courses.length && <p className="text-[12px] text-muted">لا كورسات منشورة لهذا الصف بعد.</p>}
              </div>
            </div>
          </aside>
        </div>

        {courses.length > 0 && (
          <div className="mt-10">
            <SectionHead eyebrow="كورسات الصف" title={`كورسات ${grade.name}`} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
