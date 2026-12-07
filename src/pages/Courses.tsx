import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { courseProgress, hasCourseAccess, hasLectureAccess, lecturesOf } from '@/lib/selectors';
import { fmtMoney, fmtMinutes } from '@/lib/format';
import { CoverArt } from '@/components/art';
import CourseCard from '@/components/CourseCard';
import Icon from '@/components/Icon';
import { Badge, EmptyState, Input, SectionHead, Select, cn } from '@/components/ui';

export function CoursesPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const [grade, setGrade] = useState('all');
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => db.courses.filter((c) => c.published)
    .filter((c) => (grade === 'all' ? true : c.gradeId === grade))
    .filter((c) => (kind === 'all' ? true : c.kind === kind))
    .filter((c) => (q ? (c.title + c.description + c.subject).includes(q.trim()) : true)), [db.courses, grade, kind, q]);

  return (
    <div className="container-page py-10">
      <SectionHead eyebrow="الكورسات" title="كل الكورسات المتاحة" desc="فلتر بالصف أو النوع، أو ابحث باسم الكورس أو المادة." />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث: تاريخ، جغرافيا، مراجعة..." className="ps-9" aria-label="بحث" />
        </div>
        <Select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="الصف">
          <option value="all">كل الصفوف</option>
          {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
        <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="النوع">
          <option value="all">كل الأنواع</option>
          <option value="course">كورس</option>
          <option value="revision">مراجعة نهائية</option>
          <option value="exam">امتحانات</option>
        </Select>
      </div>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <CourseCard key={c.id} course={c} />)}</div>
      ) : (
        <EmptyState icon="search" title="لا توجد كورسات مطابقة" desc="جرّب تغيير الفلتر أو كلمة البحث." />
      )}
    </div>
  );
}

export function CoursePage() {
  const { courseId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return <div className="container-page py-20 text-center text-ink/60">الكورس غير موجود.</div>;
  const lectures = lecturesOf(db, course.id);
  const grade = db.grades.find((g) => g.id === course.gradeId);
  const owned = hasCourseAccess(db, user?.id, course.id);
  const progress = courseProgress(db, user?.id, course.id);
  const minutes = lectures.reduce((a, b) => a + b.durationSec, 0);

  const buy = () => {
    if (!user) { navigate(`/register?course=${course.id}`); return; }
    if (user.role !== 'student') { navigate('/demo'); return; }
    navigate(`/app/store?item=course:${course.id}`);
  };

  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="container-page grid gap-8 py-8 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <nav className="mb-3 flex items-center gap-1.5 text-[11.5px] text-muted">
              <Link to="/courses" className="hover:text-gold">الكورسات</Link><Icon name="left" className="h-3 w-3" />
              <Link to={`/grades/${grade?.id}`} className="hover:text-gold">{grade?.name}</Link>
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gold">{grade?.name}</Badge>
              <Badge>{course.subject}</Badge>
              <Badge>{course.termId === 't1' ? 'الترم الأول' : 'الترم الثاني'}</Badge>
              {course.kind !== 'course' && <Badge tone="navy">{course.kind === 'revision' ? 'مراجعة نهائية' : 'امتحانات'}</Badge>}
            </div>
            <h1 className="mt-3 font-display text-[28px] leading-tight text-ink sm:text-[34px]">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-[14px] leading-8 text-ink/65">{course.longDescription}</p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-ink/60">
              <span className="flex items-center gap-1.5"><Icon name="video" className="h-4 w-4 text-gold" /> {lectures.length} محاضرة</span>
              <span className="flex items-center gap-1.5"><Icon name="clock" className="h-4 w-4 text-gold" /> {fmtMinutes(minutes)}</span>
              <span className="flex items-center gap-1.5"><Icon name="file" className="h-4 w-4 text-gold" /> مذكرات PDF لكل محاضرة</span>
              <span className="flex items-center gap-1.5"><Icon name="exam" className="h-4 w-4 text-gold" /> امتحان بعد كل محاضرة</span>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl2 border border-line">
            <div className="aspect-[16/10]"><CoverArt name={course.cover} className="h-full w-full" /></div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-display text-[18px] text-ink">ماذا ستتعلم؟</h2>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {course.outcomes.map((o) => (
                <li key={o} className="flex items-start gap-2 text-[13px] leading-6 text-ink/75">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{o}
                </li>
              ))}
            </ul>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-sand/40 px-4 py-3">
              <h2 className="font-display text-[16px] text-ink">محتوى الكورس</h2>
              <span className="text-[11.5px] text-muted">{lectures.length} محاضرة · {fmtMinutes(minutes)}</span>
            </div>
            <ul className="divide-y divide-line">
              {lectures.map((l, i) => {
                const access = hasLectureAccess(db, user?.id, l);
                const p = db.progress.find((x) => x.studentId === user?.id && x.lectureId === l.id);
                return (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-[11px] font-bold text-ink/60">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-ink">{l.title}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-muted">
                        <span>{fmtMinutes(l.durationSec)}</span>
                        {l.pdf && <span className="flex items-center gap-1"><Icon name="file" className="h-3 w-3" /> ملخص PDF</span>}
                        {l.examId && <span className="flex items-center gap-1"><Icon name="exam" className="h-3 w-3" /> امتحان</span>}
                        {l.homework && <span className="flex items-center gap-1"><Icon name="edit" className="h-3 w-3" /> واجب</span>}
                      </p>
                    </div>
                    {l.free && <Badge tone="ok">مجانية</Badge>}
                    {access ? (
                      <Link to={`/app/lecture/${l.id}`} className={cn('btn-sm', p?.completed ? 'btn-outline' : 'btn-primary')}>
                        {p?.completed ? 'مراجعة' : p && p.positionSec > 5 ? 'أكمل' : 'ابدأ'}
                      </Link>
                    ) : (
                      <span className="flex items-center gap-1 text-[11.5px] text-muted"><Icon name="lock" className="h-3.5 w-3.5" /> مغلق</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-[18px] text-ink">أسئلة عن الكورس</h2>
            <div className="mt-3 space-y-3 text-[13px] leading-7 text-ink/70">
              <p><strong className="text-ink">هل الكورس يشمل امتحانات؟</strong> نعم، لكل محاضرة امتحان قصير، وكورس المراجعة يشمل امتحاناً شاملاً.</p>
              <p><strong className="text-ink">هل المحتوى متاح مدى الحياة؟</strong> الاشتراك ساري حتى نهاية العام الدراسي (تاريخ تجريبي)، ويمكنك مراجعة أي محاضرة في أي وقت.</p>
              <p><strong className="text-ink">هل يوجد محتوى مجاني؟</strong> المحاضرات المعلَّمة بـ«مجانية» مفتوحة بالكامل قبل الاشتراك.</p>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:h-fit">
          <div className="card p-5">
            {owned ? (
              <>
                <p className="text-[12px] text-muted">أنت مشترك في هذا الكورس</p>
                <p className="mt-1 font-display text-2xl text-ok">تقدمك {progress.percent}%</p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-ok" style={{ width: `${progress.percent}%` }} />
                </div>
                <p className="mt-2 text-[11.5px] text-muted">{progress.done} من {progress.total} محاضرات مكتملة</p>
                <Link to="/app/courses" className="btn-primary mt-4 w-full">اذهب إلى كورساتي</Link>
              </>
            ) : (
              <>
                <div className="flex items-end gap-2">
                  <span className="font-display text-3xl text-ink">{fmtMoney(course.price)}</span>
                  {course.oldPrice && <span className="text-[13px] text-muted line-through">{fmtMoney(course.oldPrice)}</span>}
                </div>
                <p className="mt-1 text-[11.5px] text-muted">سعر تجريبي للعرض — الدفع محاكاة كاملة بدون تحصيل حقيقي.</p>
                <button onClick={buy} className="btn-primary mt-4 w-full">{user ? 'اشترك الآن' : 'أنشئ حساب واشترك'}</button>
                {lectures.some((l) => l.free) && (
                  <Link to={`/app/lecture/${lectures.find((l) => l.free)!.id}`} className="btn-outline mt-2 w-full">
                    <Icon name="play" className="h-4 w-4" /> جرّب المحاضرة المجانية
                  </Link>
                )}
                <ul className="mt-4 space-y-2 border-t border-line pt-4 text-[12px] text-ink/65">
                  <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-ok" /> وصول كامل لكل المحاضرات</li>
                  <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-ok" /> مذكرات PDF وواجبات</li>
                  <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-ok" /> امتحانات وتصحيح فوري</li>
                  <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-ok" /> تقرير تقدم لولي الأمر</li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {['محفظة', 'كود سنتر', 'فوري', 'فودافون كاش', 'إنستاباي', 'فيزا'].map((m) => (
                    <span key={m} className="rounded border border-line px-2 py-1 text-[10px] text-muted">{m}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
