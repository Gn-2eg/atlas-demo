import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { deleteExam, deleteQuestion, upsertExam, upsertQuestion } from '@/lib/actions';
import { gradeName } from '@/lib/selectors';
import { fmtDate } from '@/lib/format';
import type { Exam, GradeId, Question, QuestionType } from '@/data/types';
import Icon from '@/components/Icon';
import { Badge, Button, Confirm, EmptyState, Field, Input, Modal, Select, Switch, Textarea, cn, useToast } from '@/components/ui';

const newId = (p: string) => `${p}-${Date.now().toString(36)}`;
const TYPE_LABEL: Record<QuestionType, string> = { mcq: 'اختيار متعدد', truefalse: 'صح / خطأ', essay: 'مقالي', map: 'خريطة' };

export function ExamsAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [del, setDel] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الامتحانات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{db.exams.length} امتحان · {db.attempts.filter((a) => a.status === 'submitted').length} محاولة مُسلَّمة</p>
        </div>
        <Link to="/teacher/exams/new" className="btn-primary btn-sm"><Icon name="plus" className="h-4 w-4" /> امتحان جديد</Link>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الامتحان</th><th>الصف</th><th>النوع</th><th>أسئلة</th><th>المدة</th><th>النجاح</th><th>محاولات</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {db.exams.map((e) => {
              const attempts = db.attempts.filter((a) => a.examId === e.id && a.status === 'submitted');
              return (
                <tr key={e.id}>
                  <td className="font-semibold text-ink/85">{e.title}</td>
                  <td className="text-ink/60">{gradeName(db, e.gradeId)}</td>
                  <td><Badge tone={e.kind === 'comprehensive' ? 'gold' : e.kind === 'unit' ? 'navy' : 'neutral'}>{e.kind === 'comprehensive' ? 'شامل' : e.kind === 'unit' ? 'وحدة' : 'محاضرة'}</Badge></td>
                  <td>{e.questionIds.length}</td>
                  <td>{e.durationMin} د</td>
                  <td>{e.passScore}%</td>
                  <td>{attempts.length}</td>
                  <td><Badge tone={e.published ? 'ok' : 'warn'}>{e.published ? 'منشور' : 'مسودة'}</Badge></td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link to={`/teacher/exams/${e.id}`} className="btn-ghost btn-sm"><Icon name="edit" className="h-3.5 w-3.5" /></Link>
                      <button className="btn-ghost btn-sm" onClick={() => { upsertExam({ ...e, published: !e.published }); toast(e.published ? 'تم إخفاء الامتحان' : 'تم نشر الامتحان'); }}><Icon name={e.published ? 'eye' : 'check'} className="h-3.5 w-3.5" /></button>
                      <button className="btn-ghost btn-sm text-danger" onClick={() => setDel(e.id)}><Icon name="trash" className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Confirm open={Boolean(del)} title="حذف الامتحان" onCancel={() => setDel(null)} onConfirm={() => { if (del) { deleteExam(del); toast('تم حذف الامتحان'); } setDel(null); }} />
    </div>
  );
}

export function ExamEditor() {
  const { examId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const nav = useNavigate();
  const toast = useToast();
  const existing = db.exams.find((e) => e.id === examId);
  const [form, setForm] = useState<Exam>(existing ?? {
    id: newId('exam'), title: '', gradeId: 'sec3', subject: 'التاريخ', courseId: null, lectureId: null, kind: 'comprehensive',
    durationMin: 30, questionIds: [], shuffle: true, passScore: 60, attemptsAllowed: 2, published: false, createdAt: new Date().toISOString(),
  });
  const bank = db.questions.filter((q) => q.gradeId === form.gradeId);
  const set = <K extends keyof Exam>(k: K, v: Exam[K]) => setForm((f) => ({ ...f, [k]: v }));
  const totalPoints = form.questionIds.reduce((a, id) => a + (db.questions.find((q) => q.id === id)?.points ?? 0), 0);

  const save = () => {
    if (!form.title.trim()) { toast('اكتب عنوان الامتحان', 'err'); return; }
    if (!form.questionIds.length) { toast('اختر سؤالاً واحداً على الأقل', 'err'); return; }
    upsertExam(form);
    toast(existing ? 'تم حفظ الامتحان' : 'تم إنشاء الامتحان');
    nav('/teacher/exams');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">{existing ? 'تعديل الامتحان' : 'امتحان جديد'}</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{form.questionIds.length} سؤال · {totalPoints} درجة</p>
        </div>
        <div className="flex gap-2"><Link to="/teacher/exams" className="btn-ghost btn-sm">رجوع</Link><Button size="sm" onClick={save}>حفظ</Button></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="card space-y-3 p-5">
          <Field label="عنوان الامتحان"><Input value={form.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="الصف"><Select value={form.gradeId} onChange={(e) => set('gradeId', e.target.value as GradeId)}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
            <Field label="المادة"><Input value={form.subject} onChange={(e) => set('subject', e.target.value)} /></Field>
            <Field label="النوع">
              <Select value={form.kind} onChange={(e) => set('kind', e.target.value as Exam['kind'])}>
                <option value="lecture">امتحان محاضرة</option><option value="unit">امتحان وحدة</option><option value="comprehensive">امتحان شامل</option>
              </Select>
            </Field>
            <Field label="الكورس (اختياري)">
              <Select value={form.courseId ?? ''} onChange={(e) => set('courseId', e.target.value || null)}>
                <option value="">عام</option>
                {db.courses.filter((c) => c.gradeId === form.gradeId).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
            </Field>
            <Field label="المدة (دقيقة)"><Input type="number" value={form.durationMin} onChange={(e) => set('durationMin', Number(e.target.value))} /></Field>
            <Field label="درجة النجاح %"><Input type="number" value={form.passScore} onChange={(e) => set('passScore', Number(e.target.value))} /></Field>
            <Field label="عدد المحاولات"><Input type="number" value={form.attemptsAllowed} onChange={(e) => set('attemptsAllowed', Number(e.target.value))} /></Field>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-line pt-3">
            <Switch checked={form.shuffle} onChange={(v) => set('shuffle', v)} label="ترتيب عشوائي" />
            <Switch checked={form.published} onChange={(v) => set('published', v)} label="منشور" />
          </div>
          <p className="rounded-lg bg-sand/50 px-3 py-2 text-[11px] leading-5 text-ink/60">
            بعد الحفظ سيظهر الامتحان للطلاب في صفحة الامتحانات حسب الصف، مع احتساب المحاولات والنجاح تلقائياً.
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[15px] text-ink">بنك الأسئلة — {gradeName(db, form.gradeId)}</p>
            <Link to="/teacher/questions" className="text-[11.5px] text-gold-deep hover:underline">إضافة سؤال</Link>
          </div>
          <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pe-1">
            {bank.map((q) => {
              const picked = form.questionIds.includes(q.id);
              return (
                <label key={q.id} className={cn('flex cursor-pointer items-start gap-2 rounded-lg border p-2.5', picked ? 'border-gold bg-gold/5' : 'border-line hover:border-gold/40')}>
                  <input type="checkbox" checked={picked} onChange={() => set('questionIds', picked ? form.questionIds.filter((x) => x !== q.id) : [...form.questionIds, q.id])} className="mt-1 accent-[rgb(var(--c-gold))]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-ink/80">{q.text}</span>
                    <span className="mt-0.5 flex gap-1.5 text-[10px] text-muted">
                      <Badge>{TYPE_LABEL[q.type]}</Badge>{q.points} درجة · {q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'medium' ? 'متوسط' : 'صعب'}
                    </span>
                  </span>
                </label>
              );
            })}
            {!bank.length && <EmptyState icon="file" title="لا أسئلة لهذا الصف" desc="أضف أسئلة من بنك الأسئلة أولاً." action={<Link to="/teacher/questions" className="btn-primary btn-sm">بنك الأسئلة</Link>} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuestionsBank() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [type, setType] = useState('all');
  const [grade, setGrade] = useState('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Question | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const list = useMemo(() => db.questions.filter((x) =>
    (type === 'all' || x.type === type) && (grade === 'all' || x.gradeId === grade) && (!q || x.text.includes(q))), [db.questions, type, grade, q]);

  const blank = (): Question => ({
    id: newId('q'), type: 'mcq', text: '', options: [{ id: 'a', text: '' }, { id: 'b', text: '' }, { id: 'c', text: '' }, { id: 'd', text: '' }],
    correct: 'a', explanation: '', points: 2, difficulty: 'medium', gradeId: 'sec3', subject: 'التاريخ', tags: [], unit: '',
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">بنك الأسئلة</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{db.questions.length} سؤال — اختيار متعدد، صح/خطأ، مقالي، وخريطة.</p>
        </div>
        <Button size="sm" onClick={() => setEdit(blank())}><Icon name="plus" className="h-4 w-4" /> سؤال جديد</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في نص السؤال..." className="max-w-xs" />
        <Select value={type} onChange={(e) => setType(e.target.value)} className="w-auto">
          <option value="all">كل الأنواع</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-auto">
          <option value="all">كل الصفوف</option>
          {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>السؤال</th><th>النوع</th><th>الصف</th><th>الدرس</th><th>الدرجة</th><th>الصعوبة</th><th></th></tr></thead>
          <tbody>
            {list.map((x) => (
              <tr key={x.id}>
                <td className="max-w-[380px]"><p className="truncate font-semibold text-ink/85">{x.text}</p></td>
                <td><Badge tone={x.type === 'map' ? 'navy' : 'neutral'}>{TYPE_LABEL[x.type]}</Badge></td>
                <td className="text-ink/60">{gradeName(db, x.gradeId)}</td>
                <td className="text-ink/60">{x.unit || '—'}</td>
                <td>{x.points}</td>
                <td className="text-ink/60">{x.difficulty === 'easy' ? 'سهل' : x.difficulty === 'medium' ? 'متوسط' : 'صعب'}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => setEdit(x)}><Icon name="edit" className="h-3.5 w-3.5" /></button>
                    <button className="btn-ghost btn-sm text-danger" onClick={() => setDel(x.id)}><Icon name="trash" className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا أسئلة مطابقة.</p>}
      </div>

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={db.questions.some((x) => x.id === edit.id) ? 'تعديل سؤال' : 'سؤال جديد'} size="lg"
          footer={<><Button variant="ghost" onClick={() => setEdit(null)}>إلغاء</Button>
            <Button onClick={() => {
              if (!edit.text.trim()) { toast('اكتب نص السؤال', 'err'); return; }
              if (edit.type === 'mcq' && (edit.options ?? []).some((o) => !o.text.trim())) { toast('املأ كل الاختيارات', 'err'); return; }
              upsertQuestion({ ...edit, tags: edit.tags.length ? edit.tags : [edit.unit || edit.subject] });
              toast('تم حفظ السؤال');
              setEdit(null);
            }}>حفظ</Button></>}>
          <div className="space-y-3">
            <Field label="نص السؤال"><Textarea value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="النوع"><Select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as QuestionType })}>{Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
              <Field label="الصف"><Select value={edit.gradeId} onChange={(e) => setEdit({ ...edit, gradeId: e.target.value as GradeId })}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
              <Field label="الدرجة"><Input type="number" value={edit.points} onChange={(e) => setEdit({ ...edit, points: Number(e.target.value) })} /></Field>
            </div>
            {edit.type === 'mcq' && (
              <div className="space-y-2">
                <p className="label">الاختيارات (حدد الصحيح)</p>
                {(edit.options ?? []).map((o, i) => (
                  <div key={o.id} className="flex items-center gap-2">
                    <input type="radio" checked={edit.correct === o.id} onChange={() => setEdit({ ...edit, correct: o.id })} className="accent-[rgb(var(--c-gold))]" />
                    <Input value={o.text} onChange={(e) => {
                      const opts = [...(edit.options ?? [])];
                      opts[i] = { ...o, text: e.target.value };
                      setEdit({ ...edit, options: opts });
                    }} placeholder={`الاختيار ${i + 1}`} />
                  </div>
                ))}
              </div>
            )}
            {edit.type === 'truefalse' && (
              <Field label="الإجابة الصحيحة"><Select value={edit.correct} onChange={(e) => setEdit({ ...edit, correct: e.target.value })}><option value="true">صح</option><option value="false">خطأ</option></Select></Field>
            )}
            {edit.type === 'map' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="نوع الخريطة"><Select value={edit.mapKind ?? 'egypt'} onChange={(e) => setEdit({ ...edit, mapKind: e.target.value as 'world' | 'egypt' })}><option value="egypt">مصر</option><option value="world">العالم</option></Select></Field>
                <Field label="كود الإجابة (اسم المحافظة/الدولة)"><Input value={edit.correct} onChange={(e) => setEdit({ ...edit, correct: e.target.value })} /></Field>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="الوحدة / الدرس"><Input value={edit.unit ?? ''} onChange={(e) => setEdit({ ...edit, unit: e.target.value })} /></Field>
              <Field label="الصعوبة"><Select value={edit.difficulty} onChange={(e) => setEdit({ ...edit, difficulty: e.target.value as Question['difficulty'] })}><option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">صعب</option></Select></Field>
            </div>
            <Field label="شرح الإجابة"><Textarea value={edit.explanation} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} className="min-h-16" /></Field>
            <p className="text-[11px] text-muted">تاريخ الإنشاء: {fmtDate(db.seededAt)} — لا تُنشر الأسئلة للطلاب إلا من داخل امتحان.</p>
          </div>
        </Modal>
      )}

      <Confirm open={Boolean(del)} title="حذف السؤال" desc="سيُحذف السؤال من بنك الأسئلة ومن أي امتحان يحتويه." onCancel={() => setDel(null)} onConfirm={() => { if (del) { deleteQuestion(del); toast('تم حذف السؤال'); } setDel(null); }} />
    </div>
  );
}
