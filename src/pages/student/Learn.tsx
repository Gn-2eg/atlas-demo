import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import {
  courseOf, courseProgress, examStatus, hasLectureAccess, lecturePrice, lecturesOf, subsOf,
} from '@/lib/selectors';
import { completeLecture, savePosition, submitHomework } from '@/lib/actions';
import { fmtDate, fmtMinutes } from '@/lib/format';
import { CoverArt } from '@/components/art';
import Icon from '@/components/Icon';
import VideoPlayer from '@/components/VideoPlayer';
import { Button, EmptyState, Field, Progress, Tabs, Textarea, cn, useToast } from '@/components/ui';
import { STANDALONE } from '@/lib/standalone';

export function MyCoursesPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  if (!user) return null;
  const subs = subsOf(db, user.id).filter((s) => new Date(s.endAt) > new Date());
  const ids = [...new Set(subs.flatMap((s) => (s.kind === 'course' && s.targetId ? [s.targetId] : db.courses.map((c) => c.id))))];
  const mine = ids.map((id) => courseOf(db, id)).filter(Boolean);
  const available = db.courses.filter((c) => c.published && !ids.includes(c.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[22px] text-ink">كورساتي</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">{mine.length} كورس متاح في حسابك — تقدمك محفوظ تلقائياً.</p>
      </div>

      {mine.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {mine.map((c) => {
            if (!c) return null;
            const lectures = lecturesOf(db, c.id);
            const p = courseProgress(db, user.id, c.id);
            const nextL = lectures.find((l) => !db.progress.some((x) => x.studentId === user.id && x.lectureId === l.id && x.completed)) ?? lectures[0];
            return (
              <div key={c.id} className="card overflow-hidden">
                <div className="flex gap-3 p-3">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg"><CoverArt name={c.cover} className="h-full w-full" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15px] text-ink">{c.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{c.subject} · {lectures.length} محاضرة</p>
                    <div className="mt-2"><Progress value={p.percent} tone={p.percent === 100 ? 'ok' : 'gold'} /></div>
                    <p className="mt-1 text-[10.5px] text-muted">{p.done} من {p.total} مكتملة · {p.percent}%</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2.5">
                  <span className="truncate text-[11.5px] text-ink/60">{nextL ? `التالي: ${nextL.title}` : 'كل المحاضرات مكتملة'}</span>
                  {nextL && <Link to={`/app/lecture/${nextL.id}`} className="btn-primary btn-sm shrink-0">ابدأ</Link>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon="book" title="لا كورسات في حسابك" desc="اشترك في كورس أو استخدم كود تفعيل من السنتر." action={<Link to="/app/store" className="btn-primary btn-sm">تصفح المتجر</Link>} />
      )}

      <div>
        <h2 className="font-display text-[17px] text-ink">كورسات متاحة للاشتراك</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {available.slice(0, 6).map((c) => (
            <Link key={c.id} to={`/courses/${c.id}`} className="card flex items-center gap-3 p-3 hover:border-gold/50">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg"><CoverArt name={c.cover} className="h-full w-full" /></div>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ink">{c.title}</p>
                <p className="text-[11px] text-muted">{fmtMinutes(lecturesOf(db, c.id).reduce((a, b) => a + b.durationSec, 0))}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LecturePage() {
  const { lectureId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('summary');
  const [hwText, setHwText] = useState('');

  const lecture = db.lectures.find((l) => l.id === lectureId);
  const course = courseOf(db, lecture?.courseId);
  const lectures = lecture && course ? lecturesOf(db, course.id) : [];

  const prev = useMemo(() => (lecture ? lectures.find((l) => l.order === lecture.order - 1) : undefined), [lecture, lectures]);
  const next = useMemo(() => (lecture ? lectures.find((l) => l.order === lecture.order + 1) : undefined), [lecture, lectures]);
  const progress = db.progress.find((p) => p.studentId === user?.id && p.lectureId === lectureId);
  const exam = db.exams.find((e) => e.id === lecture?.examId);
  const examSt = exam ? examStatus(db, exam, user?.id) : null;
  const hw = db.homeworks.find((h) => h.lectureId === lectureId && h.studentId === user?.id);

  if (!lecture || !course || !user) return <EmptyState title="المحاضرة غير موجودة" desc="ربما تم حذفها من المنصة." action={<Link to="/app/courses" className="btn-primary btn-sm">كورساتي</Link>} />;

  const access = hasLectureAccess(db, user.id, lecture);
  const prevExam = prev?.examId ? db.exams.find((e) => e.id === prev.examId) : null;
  const prevExamSt = prevExam ? examStatus(db, prevExam, user.id) : null;
  const locked = lecture.lockUntilExamPassed && prevExam && prevExamSt && !prevExamSt.passed;

  if (!access) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sand text-ink/50"><Icon name="lock" className="h-6 w-6" /></span>
        <h1 className="mt-4 font-display text-2xl text-ink">هذه المحاضرة ضمن كورس مغلق</h1>
        <p className="mt-2 text-[13px] leading-7 text-ink/60">اشترك في «{course.title}» بـ {course.price} ج.م، أو اشترِ هذه المحاضرة وحدها بـ {lecturePrice(db, lecture)} ج.م.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link to={`/app/store?item=course:${course.id}`} className="btn-primary">اشترك في الكورس</Link>
          <Link to={`/app/store?item=lecture:${lecture.id}`} className="btn-gold">شراء هذه المحاضرة · {lecturePrice(db, lecture)} ج.م</Link>
          <Link to={`/courses/${course.id}`} className="btn-outline">تفاصيل الكورس</Link>
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-warn/15 text-warn"><Icon name="lock" className="h-6 w-6" /></span>
        <h1 className="mt-4 font-display text-2xl text-ink">المحاضرة التالية مقفولة</h1>
        <p className="mt-2 text-[13px] leading-7 text-ink/60">
          لإكمال المشاهدة بالترتيب، اجتز امتحان المحاضرة السابقة «{prev?.title}» بنسبة {prevExam?.passScore}% على الأقل.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link to={`/app/exam/${prevExam!.id}`} className="btn-primary">ابدأ امتحان المحاضرة السابقة</Link>
          <Link to={`/app/lecture/${prev!.id}`} className="btn-outline">مراجعة المحاضرة</Link>
        </div>
      </div>
    );
  }

  const watermark = `${user.name.split(' ')[0]} · ${user.phone.slice(0, 4)}****${user.phone.slice(-3)}`;

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted">
        <Link to="/app/courses" className="hover:text-gold">كورساتي</Link>
        <Icon name="left" className="h-3 w-3" />
        <span className="truncate text-ink/70">{course.title}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_0.9fr]">
        <div className="space-y-4">
          <div>
            <h1 className="font-display text-[20px] text-ink">{lecture.title}</h1>
            <p className="mt-1 text-[11.5px] text-muted">محاضرة {lecture.order} من {lectures.length} · {fmtMinutes(lecture.durationSec)} {progress?.completed && <span className="text-ok">· مكتملة</span>}</p>
          </div>

          <VideoPlayer
            src={lecture.video}
            watermark={watermark}
            startAt={progress?.positionSec ?? 0}
            onProgress={(sec, dur) => savePosition(user.id, lecture.id, sec, dur || lecture.durationSec)}
            onEnded={() => { if (!progress?.completed) { completeLecture(user.id, lecture.id); toast('تم تسجيل إتمام المحاضرة +20 XP'); } }}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button variant={progress?.completed ? 'outline' : 'primary'} size="sm"
              onClick={() => { completeLecture(user.id, lecture.id); toast('تم تسجيل إتمام المحاضرة +20 XP'); }}>
              <Icon name="check" className="h-4 w-4" /> {progress?.completed ? 'مكتملة' : 'تسجيل إتمام المحاضرة'}
            </Button>
            {lecture.pdf && !STANDALONE && (
              <>
                <a href={lecture.pdf.url} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><Icon name="file" className="h-4 w-4" /> فتح المذكرة PDF</a>
                <a href={lecture.pdf.url} download className="btn-ghost btn-sm"><Icon name="download" className="h-4 w-4" /> تحميل</a>
              </>
            )}
            {exam && <Link to={`/app/exam/${exam.id}`} className="btn-gold btn-sm"><Icon name="exam" className="h-4 w-4" /> امتحان المحاضرة</Link>}
          </div>

          <div className="card overflow-hidden">
            <Tabs
              tabs={[
                { id: 'summary', label: 'ملخص الدرس' },
                { id: 'points', label: 'أهم النقاط' },
                { id: 'homework', label: 'الواجب' },
                { id: 'exam', label: 'الامتحان' },
              ]}
              active={tab} onChange={setTab}
            />
            <div className="p-5">
              {tab === 'summary' && (
                <div className="prose-ar">
                  {lecture.summary.map((p, i) => <p key={i}>{p}</p>)}
                  <p className="rounded-lg bg-sand/60 px-3 py-2 text-[12px] text-ink/60">
                    هذه المحاضرة جزء من كورس «{course.title}» — {course.subject}، {course.termId === 't1' ? 'الترم الأول' : 'الترم الثاني'}.
                  </p>
                </div>
              )}
              {tab === 'points' && (
                <ul className="space-y-2">
                  {lecture.keyPoints.map((k) => (
                    <li key={k} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-[13px] text-ink/75">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{k}
                    </li>
                  ))}
                </ul>
              )}
              {tab === 'homework' && (
                lecture.homework ? (
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{lecture.homework.title}</p>
                    <p className="mt-1 text-[13px] leading-7 text-ink/70">{lecture.homework.instructions}</p>
                    <p className="mt-1 text-[11.5px] text-muted">آخر موعد: {fmtDate(lecture.homework.dueAt)}</p>
                    {hw?.submittedAt ? (
                      <div className="mt-3 rounded-xl border border-ok/30 bg-ok/5 p-3">
                        <p className="flex items-center gap-1.5 text-[12px] font-bold text-ok"><Icon name="check" className="h-4 w-4" /> تم التسليم {fmtDate(hw.submittedAt)}</p>
                        <p className="mt-1.5 text-[12.5px] leading-6 text-ink/70">{hw.text}</p>
                        <p className="mt-1.5 text-[11.5px] text-muted">{hw.grade !== null ? `الدرجة: ${hw.grade}/10` : 'بانتظار تصحيح المدرس'}</p>
                        <Button variant="ghost" size="sm" className="mt-2" onClick={() => { setHwText(hw.text); setTab('homework'); }}>إعادة التسليم</Button>
                      </div>
                    ) : null}
                    {!hw?.submittedAt && (
                      <div className="mt-3 space-y-2">
                        <Field label="إجابتك"><Textarea value={hwText} onChange={(e) => setHwText(e.target.value)} placeholder="اكتب إجابتك هنا..." /></Field>
                        <Button size="sm" onClick={() => {
                          if (hwText.trim().length < 10) { toast('اكتب إجابة أطول قليلاً', 'err'); return; }
                          submitHomework(user.id, lecture.id, hwText.trim());
                          toast('تم تسليم الواجب +10 XP');
                        }}>تسليم الواجب</Button>
                      </div>
                    )}
                  </div>
                ) : <p className="text-[12.5px] text-muted">لا يوجد واجب على هذه المحاضرة.</p>
              )}
              {tab === 'exam' && (
                exam ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">{exam.title}</p>
                      <p className="mt-1 text-[11.5px] text-muted">{exam.questionIds.length} سؤال · {exam.durationMin} دقيقة · النجاح {exam.passScore}%</p>
                      {examSt && examSt.attempts > 0 && <p className="mt-1 text-[11.5px] text-ink/60">أفضل نتيجة: {examSt.best}% — محاولات {examSt.attempts}/{exam.attemptsAllowed}</p>}
                    </div>
                    <Link to={`/app/exam/${exam.id}`} className="btn-primary btn-sm">{examSt?.attempts ? 'إعادة المحاولة' : 'ابدأ الامتحان'}</Link>
                  </div>
                ) : <p className="text-[12.5px] text-muted">لا يوجد امتحان على هذه المحاضرة.</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {prev ? <Link to={`/app/lecture/${prev.id}`} className="btn-outline btn-sm"><Icon name="right" className="h-4 w-4" /> المحاضرة السابقة</Link> : <span />}
            {next ? (
              <Button size="sm" onClick={() => navigate(`/app/lecture/${next.id}`)}>
                المحاضرة التالية <Icon name="left" className="h-4 w-4" />
              </Button>
            ) : <span />}
          </div>
        </div>

        <aside className="card h-fit overflow-hidden lg:sticky lg:top-20">
          <div className="border-b border-line bg-sand/40 px-4 py-3">
            <p className="font-display text-[15px] text-ink">قائمة المحاضرات</p>
            <p className="text-[11px] text-muted">{course.title}</p>
          </div>
          <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
            {lectures.map((l) => {
              const p = db.progress.find((x) => x.studentId === user.id && x.lectureId === l.id);
              const active = l.id === lecture.id;
              const lExam = l.examId ? db.exams.find((e) => e.id === l.examId) : null;
              const lExamSt = lExam ? examStatus(db, lExam, user.id) : null;
              return (
                <li key={l.id}>
                  <Link to={`/app/lecture/${l.id}`} className={cn('flex items-start gap-2.5 px-4 py-3 hover:bg-sand/40', active && 'bg-sand/60')}>
                    <span className={cn('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold',
                      p?.completed ? 'bg-ok text-white' : active ? 'bg-gold text-navy-deep' : 'bg-sand text-ink/50')}>
                      {p?.completed ? <Icon name="check" className="h-3 w-3" /> : l.order}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[12.5px]', active ? 'font-bold text-ink' : 'text-ink/75')}>{l.title}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-[10.5px] text-muted">
                        {fmtMinutes(l.durationSec)}
                        {lExamSt?.passed && <span className="text-ok">· اجتزت الامتحان</span>}
                        {l.free && <span className="text-gold">· مجانية</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line px-4 py-3">
            <Progress value={courseProgress(db, user.id, course.id).percent} />
            <p className="mt-1.5 text-[11px] text-muted">تقدمك في الكورس: {courseProgress(db, user.id, course.id).percent}%</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
