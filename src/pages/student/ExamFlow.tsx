import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { examQuestions, examStatus, myExams } from '@/lib/selectors';
import { saveAnswer, startAttempt, submitAttempt } from '@/lib/actions';
import { fmtCountdown, fmtDate } from '@/lib/format';
import { Donut } from '@/components/charts';
import Icon from '@/components/Icon';
import { EgyptMap, WorldMap, useMapLookup } from '@/components/MapView';
import { Badge, Button, EmptyState, Modal, Textarea, cn, useToast } from '@/components/ui';
import type { Question } from '@/data/types';

export function ExamsPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  if (!user) return null;
  const exams = myExams(db, user.id);
  const attempts = db.attempts.filter((a) => a.studentId === user.id && a.status === 'submitted');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[22px] text-ink">الامتحانات</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">امتحانات المحاضرات والامتحانات الشاملة لصفك — بتوقيت حقيقي وتصحيح فوري.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {exams.map((e) => {
          const st = examStatus(db, e, user.id);
          return (
            <div key={e.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] text-ink">{e.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{e.subject} · {e.kind === 'comprehensive' ? 'شامل' : e.kind === 'unit' ? 'وحدة' : 'محاضرة'}</p>
                </div>
                <Badge tone={st.passed ? 'ok' : st.attempts ? 'warn' : 'neutral'}>{st.passed ? 'مجتاز' : st.attempts ? `${st.best}%` : 'جديد'}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                <span className="flex items-center gap-1"><Icon name="exam" className="h-3.5 w-3.5" /> {e.questionIds.length} سؤال</span>
                <span className="flex items-center gap-1"><Icon name="clock" className="h-3.5 w-3.5" /> {e.durationMin} دقيقة</span>
                <span className="flex items-center gap-1"><Icon name="target" className="h-3.5 w-3.5" /> النجاح {e.passScore}%</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="text-[11px] text-muted">محاولات {st.attempts}/{e.attemptsAllowed}</span>
                <Link to={`/app/exam/${e.id}`} className={cn('btn-sm', st.passed ? 'btn-outline' : 'btn-primary')}>
                  {st.attempts ? 'إعادة' : 'ابدأ'}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="mb-3 font-display text-[17px] text-ink">سجل المحاولات</h2>
        {attempts.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>الامتحان</th><th>التاريخ</th><th>الدرجة</th><th>النسبة</th><th /></tr></thead>
              <tbody>
                {attempts.map((a) => {
                  const e = db.exams.find((x) => x.id === a.examId);
                  const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
                  return (
                    <tr key={a.id}>
                      <td className="font-semibold text-ink/80">{e?.title}</td>
                      <td className="text-ink/60">{fmtDate(a.submittedAt)}</td>
                      <td>{a.score} / {a.maxScore}</td>
                      <td><Badge tone={pct >= 70 ? 'ok' : pct >= 50 ? 'warn' : 'danger'}>{pct}%</Badge></td>
                      <td><Link to={`/app/result/${a.id}`} className="text-[12px] font-semibold text-gold-deep hover:underline">مراجعة</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon="exam" title="لا محاولات بعد" desc="ابدأ أول امتحان وسيظهر سجلك هنا." />}
      </div>
    </div>
  );
}

function QuestionView({ q, value, onChange }: { q: Question; value: string; onChange: (v: string) => void }) {
  const { nameOf } = useMapLookup();
  if (q.type === 'mcq') {
    return (
      <div className="space-y-2">
        {q.options?.map((o) => (
          <button key={o.id} onClick={() => onChange(o.id)}
            className={cn('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-start text-[13.5px] transition-colors',
              value === o.id ? 'border-gold bg-gold/10 text-ink' : 'border-line text-ink/75 hover:border-gold/50')}>
            <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold',
              value === o.id ? 'bg-gold text-navy-deep' : 'bg-sand text-ink/50')}>{o.id.toUpperCase()}</span>
            {o.text}
          </button>
        ))}
      </div>
    );
  }
  if (q.type === 'truefalse') {
    return (
      <div className="grid grid-cols-2 gap-2">
        {[{ id: 'true', t: 'صح' }, { id: 'false', t: 'خطأ' }].map((o) => (
          <button key={o.id} onClick={() => onChange(o.id)}
            className={cn('rounded-xl border px-4 py-3 text-[13.5px] font-semibold transition-colors',
              value === o.id ? 'border-gold bg-gold/10 text-ink' : 'border-line text-ink/70 hover:border-gold/50')}>{o.t}</button>
        ))}
      </div>
    );
  }
  if (q.type === 'map') {
    const Map = q.mapKind === 'egypt' ? EgyptMap : WorldMap;
    return (
      <div>
        <p className="mb-2 text-[12px] text-ink/60">اضغط على الموقع الصحيح على الخريطة.</p>
        <Map className="h-[300px] w-full sm:h-[360px]" picked={value || null} onPick={(id) => onChange(id)} />
        <p className="mt-2 text-[12px] text-ink/70">اختيارك: <strong>{value ? nameOf(value) : 'لم تختر بعد'}</strong></p>
      </div>
    );
  }
  return <Textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="اكتب إجابتك المقالية هنا..." className="min-h-32" />;
}

export function ExamPage() {
  const { examId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const toast = useToast();
  const exam = db.exams.find((e) => e.id === examId);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const submitted = useRef(false);

  const liveAttempt = useMemo(() => {
    if (!user || !exam) return null;
    return db.attempts.find((a) => a.examId === exam.id && a.studentId === user.id && a.status === 'in-progress') ?? null;
  }, [db.attempts, exam, user]);

  const attempt = db.attempts.find((a) => a.id === attemptId) ?? null;
  const questions = useMemo(() => (exam ? examQuestions(db, exam, attempt?.order) : []), [db, exam, attempt?.order]);

  useEffect(() => {
    if (!attempt || !exam) return;
    const end = new Date(attempt.startedAt).getTime() + exam.durationMin * 60000;
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !submitted.current) {
        submitted.current = true;
        submitAttempt(attempt.id);
        toast('انتهى الوقت وتم تسليم الامتحان تلقائياً', 'info');
        navigate(`/app/result/${attempt.id}`);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [attempt, exam, navigate, toast]);

  if (!exam || !user) return <EmptyState title="الامتحان غير موجود" action={<Link to="/app/exams" className="btn-primary btn-sm">رجوع</Link>} />;
  const st = examStatus(db, exam, user.id);

  if (!attempt) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card p-6">
          <Badge tone="gold">{exam.subject}</Badge>
          <h1 className="mt-2 font-display text-2xl text-ink">{exam.title}</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{exam.kind === 'comprehensive' ? 'امتحان شامل' : 'امتحان محاضرة'} · {exam.questionIds.length} سؤال · {exam.durationMin} دقيقة</p>
          <ul className="mt-4 space-y-2 text-[12.5px] leading-6 text-ink/70">
            <li className="flex items-start gap-2"><Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> التوقيت يبدأ بمجرد الضغط على «ابدأ»، ولا يتوقف عند الخروج من الصفحة.</li>
            <li className="flex items-start gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> يمكنك التنقل بين الأسئلة وتعديل إجابتك قبل التسليم.</li>
            <li className="flex items-start gap-2"><Icon name="exam" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> الأسئلة الموضوعية تُصحح فوراً، والأسئلة المقالية تُصحح من المدرس.</li>
            <li className="flex items-start gap-2"><Icon name="target" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> النجاح {exam.passScore}% — المحاولات {st.attempts} من {exam.attemptsAllowed}.</li>
          </ul>
          {liveAttempt && (
            <div className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-3 text-[12px] text-warn">
              لديك محاولة لم تُسلَّم. يمكنك استكمالها الآن قبل بدء محاولة جديدة.
              <Button size="sm" className="ms-2" onClick={() => { setAttemptId(liveAttempt.id); submitted.current = false; }}>استكمال المحاولة</Button>
            </div>
          )}
          <div className="mt-5 flex gap-2">
            <Button disabled={!st.canRetry && !liveAttempt} onClick={() => {
              const a = startAttempt(exam.id, user.id);
              setAttemptId(a.id);
              submitted.current = false;
            }}>ابدأ الامتحان</Button>
            <Link to="/app/exams" className="btn-outline">رجوع</Link>
          </div>
          {!st.canRetry && <p className="mt-2 text-[11.5px] text-danger">استنفدت عدد المحاولات المسموح بها.</p>}
        </div>
      </div>
    );
  }

  const q = questions[idx];
  const answered = questions.filter((x) => attempt.answers[x.id]?.value).length;
  const value = attempt.answers[q?.id ?? '']?.value ?? '';

  return (
    <div className="space-y-4">
      <div className="card sticky top-14 z-20 flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-ink">{exam.title}</p>
          <p className="text-[11px] text-muted">{answered} من {questions.length} سؤال تمت الإجابة</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('rounded-lg px-3 py-1.5 font-display text-[15px] tabular-nums', remaining < 60 ? 'bg-danger/10 text-danger' : 'bg-sand text-ink')}>
            {fmtCountdown(remaining)}
          </span>
          <Button size="sm" variant="gold" onClick={() => setConfirmOpen(true)}>تسليم</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
        <div className="card p-5">
          {q ? (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-muted">سؤال {idx + 1} من {questions.length}</span>
                <div className="flex items-center gap-1.5">
                  <Badge tone={q.difficulty === 'easy' ? 'ok' : q.difficulty === 'hard' ? 'danger' : 'warn'}>
                    {q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'hard' ? 'متقدم' : 'متوسط'}
                  </Badge>
                  <Badge>{q.points} درجة</Badge>
                </div>
              </div>
              <p className="mb-4 text-[15px] font-semibold leading-8 text-ink">{q.text}</p>
              <QuestionView q={q} value={value} onChange={(v) => saveAnswer(attempt.id, q.id, v)} />
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
                <Button variant="outline" size="sm" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><Icon name="right" className="h-4 w-4" /> السابق</Button>
                <Button size="sm" disabled={idx === questions.length - 1} onClick={() => setIdx(idx + 1)}>التالي <Icon name="left" className="h-4 w-4" /></Button>
              </div>
            </>
          ) : <p className="text-[13px] text-muted">لا أسئلة في هذا الامتحان.</p>}
        </div>

        <aside className="card h-fit p-4">
          <p className="mb-2 text-[12px] font-bold text-ink">خريطة الأسئلة</p>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((x, i) => (
              <button key={x.id} onClick={() => setIdx(i)}
                className={cn('grid h-8 place-items-center rounded-md text-[11.5px] font-bold transition-colors',
                  i === idx ? 'bg-navy text-white dark:bg-gold dark:text-navy-deep'
                    : attempt.answers[x.id]?.value ? 'bg-ok/15 text-ok' : 'bg-sand text-ink/50')}>
                {i + 1}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-1 text-[10.5px] text-muted">
            <p className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-ok/40" /> تمت الإجابة</p>
            <p className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-sand" /> بدون إجابة</p>
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setConfirmOpen(true)}>تسليم الامتحان</Button>
        </aside>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="تسليم الامتحان؟"
        footer={<>
          <Button variant="ghost" onClick={() => setConfirmOpen(false)}>متابعة الحل</Button>
          <Button variant="gold" onClick={() => { submitted.current = true; submitAttempt(attempt.id); navigate(`/app/result/${attempt.id}`); }}>تسليم نهائي</Button>
        </>}>
        <p className="text-[13px] leading-7 text-ink/70">
          أجبت على {answered} من {questions.length} سؤالاً. بعد التسليم لا يمكن تعديل الإجابات، وستظهر النتيجة فوراً.
        </p>
      </Modal>
    </div>
  );
}

export function ResultPage() {
  const { attemptId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const { nameOf } = useMapLookup();
  const attempt = db.attempts.find((a) => a.id === attemptId);
  const exam = attempt ? db.exams.find((e) => e.id === attempt.examId) : null;
  if (!attempt || !exam) return <EmptyState title="النتيجة غير موجودة" action={<Link to="/app/exams" className="btn-primary btn-sm">الامتحانات</Link>} />;
  const questions = attempt.order.map((id) => db.questions.find((q) => q.id === id)).filter(Boolean) as Question[];
  const pct = attempt.maxScore ? Math.round((attempt.score / attempt.maxScore) * 100) : 0;
  const passed = pct >= exam.passScore;
  const essayPending = questions.filter((q) => q.type === 'essay' && !attempt.answers[q.id]?.graded).length;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="card overflow-hidden">
        <div className={cn('px-6 py-5 text-white', passed ? 'bg-ok' : 'bg-warn')}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[12px] text-white/80">{exam.title}</p>
              <p className="mt-1 font-display text-3xl">{pct}%</p>
              <p className="mt-1 text-[12px] text-white/85">{passed ? 'أحسنت، اجتزت الامتحان' : `لم تجتز — النجاح ${exam.passScore}%`}</p>
            </div>
            <div className="text-end">
              <p className="text-[12px] text-white/80">الدرجة</p>
              <p className="font-display text-2xl">{attempt.score} / {attempt.maxScore}</p>
              <p className="mt-1 text-[11px] text-white/70">{fmtDate(attempt.submittedAt)}</p>
            </div>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <div className="flex flex-col items-center">
            <Donut value={pct} label="النسبة" tone={passed ? 'ok' : 'gold'} />
          </div>
          <div className="sm:col-span-2">
            <p className="text-[12.5px] font-bold text-ink">ملخص</p>
            <ul className="mt-2 space-y-1.5 text-[12px] text-ink/70">
              <li className="flex justify-between"><span>إجابات صحيحة</span><strong>{Object.values(attempt.answers).filter((a) => a.correct).length}</strong></li>
              <li className="flex justify-between"><span>إجابات خاطئة</span><strong>{Object.values(attempt.answers).filter((a) => a.correct === false).length}</strong></li>
              <li className="flex justify-between"><span>أسئلة مقالية بانتظار التصحيح</span><strong>{essayPending}</strong></li>
              <li className="flex justify-between"><span>الوقت المستغرق</span><strong>{Math.max(1, Math.round((new Date(attempt.submittedAt ?? attempt.startedAt).getTime() - new Date(attempt.startedAt).getTime()) / 60000))} دقيقة</strong></li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/app/exam/${exam.id}`} className="btn-primary btn-sm">إعادة المحاولة</Link>
              <Link to="/app/exams" className="btn-outline btn-sm">كل الامتحانات</Link>
              <button className="btn-ghost btn-sm" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" /> طباعة</button>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-display text-[16px] text-ink">مراجعة الإجابات</h2>
        <div className="mt-3 space-y-3">
          {questions.map((q, i) => {
            const a = attempt.answers[q.id];
            const isEssay = q.type === 'essay';
            const ok = a?.correct;
            const answerText = (val?: string) => {
              if (!val) return 'بدون إجابة';
              if (q.type === 'mcq') return q.options?.find((o) => o.id === val)?.text ?? val;
              if (q.type === 'truefalse') return val === 'true' ? 'صح' : 'خطأ';
              if (q.type === 'map') return nameOf(val);
              return val;
            };
            return (
              <div key={q.id} className={cn('rounded-xl border p-4', isEssay ? 'border-line' : ok ? 'border-ok/30 bg-ok/5' : 'border-danger/30 bg-danger/5')}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13.5px] font-semibold leading-7 text-ink">{i + 1}. {q.text}</p>
                  <Badge tone={isEssay ? 'neutral' : ok ? 'ok' : 'danger'}>
                    {isEssay ? (a?.graded ? `${a.points}/${q.points}` : 'بانتظار التصحيح') : ok ? `+${q.points}` : '0'}
                  </Badge>
                </div>
                <div className="mt-2 space-y-1 text-[12px]">
                  <p className="text-ink/70">إجابتك: <strong className={ok ? 'text-ok' : isEssay ? 'text-ink' : 'text-danger'}>{answerText(a?.value)}</strong></p>
                  {!isEssay && !ok && <p className="text-ok">الإجابة الصحيحة: <strong>{answerText(q.correct)}</strong></p>}
                  {q.explanation && <p className="rounded-lg bg-sand/60 px-3 py-2 leading-6 text-ink/60">{q.explanation}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
