import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { deleteCourse, deleteLecture, upsertCourse, upsertLecture } from '@/lib/actions';
import { fmtDate, fmtMoney } from '@/lib/format';
import type { Course, GradeId, Lecture, TermId } from '@/data/types';
import { CoverArt } from '@/components/art';
import Icon from '@/components/Icon';
import { Badge, Button, Confirm, EmptyState, Field, Input, Modal, Select, Switch, Textarea, useToast } from '@/components/ui';

const newId = (p: string) => `${p}-${Date.now().toString(36)}`;

export function CoursesAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState('all');
  const [del, setDel] = useState<string | null>(null);
  const list = db.courses.filter((c) => (grade === 'all' || c.gradeId === grade) && c.title.includes(q));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الكورسات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{db.courses.length} كورس · {db.courses.filter((c) => c.published).length} منشور</p>
        </div>
        <Link to="/teacher/courses/new" className="btn-primary btn-sm"><Icon name="plus" className="h-4 w-4" /> كورس جديد</Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث باسم الكورس..." className="max-w-xs" />
        <Select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-auto">
          <option value="all">كل الصفوف</option>
          {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>الكورس</th><th>الصف</th><th>النوع</th><th>السعر</th><th>المحاضرات</th><th>المشتركون</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => {
              const subs = db.subscriptions.filter((s) => s.kind === 'course' && s.targetId === c.id).length;
              return (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="h-8 w-12 shrink-0 overflow-hidden rounded"><CoverArt name={c.cover} className="h-full w-full" /></span>
                      <span className="font-semibold text-ink/85">{c.title}</span>
                    </div>
                  </td>
                  <td className="text-ink/60">{db.grades.find((g) => g.id === c.gradeId)?.name}</td>
                  <td><Badge tone={c.kind === 'course' ? 'navy' : 'gold'}>{c.kind === 'course' ? 'كورس' : c.kind === 'revision' ? 'مراجعة' : 'امتحانات'}</Badge></td>
                  <td className="font-display">{fmtMoney(c.price)}</td>
                  <td>{c.lectureIds.length}</td>
                  <td>{subs}</td>
                  <td><Badge tone={c.published ? 'ok' : 'warn'}>{c.published ? 'منشور' : 'مسودة'}</Badge></td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link to={`/teacher/courses/${c.id}`} className="btn-ghost btn-sm"><Icon name="edit" className="h-3.5 w-3.5" /></Link>
                      <button className="btn-ghost btn-sm" onClick={() => { upsertCourse({ ...c, published: !c.published }); toast(c.published ? 'تم إخفاء الكورس' : 'تم نشر الكورس'); }}>
                        <Icon name={c.published ? 'eye' : 'check'} className="h-3.5 w-3.5" />
                      </button>
                      <button className="btn-ghost btn-sm text-danger" onClick={() => setDel(c.id)}><Icon name="trash" className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا كورسات مطابقة.</p>}
      </div>

      <Confirm open={Boolean(del)} title="حذف الكورس" desc="سيُحذف الكورس من القائمة. المحاضرات المرتبطة تبقى في قاعدة البيانات." onCancel={() => setDel(null)} onConfirm={() => { if (del) { deleteCourse(del); toast('تم حذف الكورس'); } setDel(null); }} />
    </div>
  );
}

export function CourseEditor() {
  const { courseId } = useParams();
  const db = useSyncExternalStore(subscribe, getDB);
  const nav = useNavigate();
  const toast = useToast();
  const existing = db.courses.find((c) => c.id === courseId);
  const isNew = !existing;
  const [form, setForm] = useState<Course>(existing ?? {
    id: newId('course'), slug: '', title: '', gradeId: 'sec3', termId: 't1', subject: 'التاريخ', kind: 'course',
    price: 200, description: '', longDescription: '', cover: 'plate', outcomes: [], lectureIds: [], published: false, createdAt: new Date().toISOString(),
  });
  const [outcomeText, setOutcomeText] = useState((existing?.outcomes ?? []).join('\n'));
  const set = <K extends keyof Course>(k: K, v: Course[K]) => setForm((f) => ({ ...f, [k]: v }));
  const lectures = db.lectures.filter((l) => form.lectureIds.includes(l.id) || l.courseId === form.id);

  const save = () => {
    if (!form.title.trim()) { toast('اكتب عنوان الكورس', 'err'); return; }
    upsertCourse({ ...form, slug: form.slug || form.id, outcomes: outcomeText.split('\n').map((s) => s.trim()).filter(Boolean) });
    toast(isNew ? 'تم إنشاء الكورس' : 'تم حفظ التعديلات');
    nav('/teacher/courses');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">{isNew ? 'كورس جديد' : 'تعديل الكورس'}</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">{isNew ? 'املأ البيانات ثم احفظ كمسودة أو انشر مباشرة.' : `آخر تحديث: ${fmtDate(form.createdAt)}`}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/teacher/courses" className="btn-ghost btn-sm">رجوع</Link>
          <Button size="sm" onClick={save}>حفظ</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="card space-y-3 p-5">
          <Field label="عنوان الكورس"><Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="مثال: تاريخ مصر الحديث — الصف الثالث الثانوي" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="الصف">
              <Select value={form.gradeId} onChange={(e) => set('gradeId', e.target.value as GradeId)}>
                {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </Field>
            <Field label="الترم">
              <Select value={form.termId} onChange={(e) => set('termId', e.target.value as TermId)}>
                <option value="t1">الترم الأول</option><option value="t2">الترم الثاني</option>
              </Select>
            </Field>
            <Field label="المادة"><Input value={form.subject} onChange={(e) => set('subject', e.target.value)} /></Field>
            <Field label="النوع">
              <Select value={form.kind} onChange={(e) => set('kind', e.target.value as Course['kind'])}>
                <option value="course">كورس</option><option value="revision">مراجعة</option><option value="exam">امتحانات</option>
              </Select>
            </Field>
            <Field label="السعر (ج.م)"><Input type="number" value={form.price} onChange={(e) => set('price', Number(e.target.value))} /></Field>
            <Field label="السعر قبل الخصم (اختياري)"><Input type="number" value={form.oldPrice ?? ''} onChange={(e) => set('oldPrice', e.target.value ? Number(e.target.value) : undefined)} /></Field>
          </div>
          <Field label="وصف قصير"><Textarea value={form.description} onChange={(e) => set('description', e.target.value)} className="min-h-16" /></Field>
          <Field label="وصف تفصيلي"><Textarea value={form.longDescription} onChange={(e) => set('longDescription', e.target.value)} /></Field>
          <Field label="مخرجات التعلم (سطر لكل مخرج)" hint="تظهر للطالب في صفحة الكورس">
            <Textarea value={outcomeText} onChange={(e) => setOutcomeText(e.target.value)} placeholder={'يفهم أسباب ثورة 1919\nيحلل معاهدة 1936'} />
          </Field>
        </div>

        <div className="space-y-4">
          <div className="card space-y-3 p-5">
            <Field label="شكل الغلاف">
              <Select value={form.cover} onChange={(e) => set('cover', e.target.value)}>
                {['plate', 'compass', 'pyramid', 'river', 'scroll'].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <div className="aspect-[16/9] overflow-hidden rounded-xl border border-line"><CoverArt name={form.cover} className="h-full w-full" /></div>
            <Switch checked={form.published} onChange={(v) => set('published', v)} label="منشور للطلاب" />
            <Switch checked={Boolean(form.featured)} onChange={(v) => set('featured', v)} label="مميز في الصفحة الرئيسية" />
          </div>
          <div className="card p-5">
            <p className="font-display text-[15px] text-ink">محاضرات الكورس</p>
            <p className="mt-1 text-[11.5px] text-muted">{lectures.length} محاضرة مرتبطة</p>
            <Link to="/teacher/lectures" className="btn-outline btn-sm mt-2">إدارة المحاضرات</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LecturesAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [courseId, setCourseId] = useState(db.courses[0]?.id ?? '');
  const [edit, setEdit] = useState<Lecture | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const course = db.courses.find((c) => c.id === courseId);
  const list = useMemo(() => db.lectures.filter((l) => l.courseId === courseId).sort((a, b) => a.order - b.order), [db.lectures, courseId]);

  const blank = (): Lecture => ({
    id: newId('lec'), courseId, title: '', order: list.length + 1, durationSec: 1800, video: 'lesson-a',
    summary: [], keyPoints: [], pdf: null, homework: null, examId: null, free: false, published: true, lockUntilExamPassed: false,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">المحاضرات والفيديوهات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">أضف محاضرات، ملازم PDF، واجبات، وامتحان لكل محاضرة.</p>
        </div>
        <div className="flex gap-2">
          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-auto max-w-[260px]">
            {db.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select>
          <Button size="sm" onClick={() => setEdit(blank())}><Icon name="plus" className="h-4 w-4" /> محاضرة</Button>
        </div>
      </div>

      {course && (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>#</th><th>المحاضرة</th><th>المدة</th><th>ملزمة</th><th>واجب</th><th>امتحان</th><th>الحالة</th><th></th></tr></thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id}>
                  <td className="text-ink/40">{l.order}</td>
                  <td className="font-semibold text-ink/85">{l.title}{l.free && <Badge tone="gold">مجانية</Badge>}</td>
                  <td className="text-ink/60">{Math.round(l.durationSec / 60)} د</td>
                  <td>{l.pdf ? <Badge tone="ok">{l.pdf.pages} صفحة</Badge> : <span className="text-ink/35">—</span>}</td>
                  <td>{l.homework ? <Badge tone="ok">واجب</Badge> : <span className="text-ink/35">—</span>}</td>
                  <td>{l.examId ? <Badge tone="navy">امتحان</Badge> : <span className="text-ink/35">—</span>}</td>
                  <td><Badge tone={l.published ? 'ok' : 'warn'}>{l.published ? 'منشورة' : 'مسودة'}</Badge></td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button className="btn-ghost btn-sm" onClick={() => setEdit(l)}><Icon name="edit" className="h-3.5 w-3.5" /></button>
                      <button className="btn-ghost btn-sm text-danger" onClick={() => setDel(l.id)}><Icon name="trash" className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <div className="p-4"><EmptyState icon="video" title="لا محاضرات في هذا الكورس" desc="أضف أول محاضرة لتبدأ." action={<Button size="sm" onClick={() => setEdit(blank())}>إضافة محاضرة</Button>} /></div>}
        </div>
      )}

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.title ? 'تعديل محاضرة' : 'محاضرة جديدة'} size="lg"
          footer={<><Button variant="ghost" onClick={() => setEdit(null)}>إلغاء</Button>
            <Button onClick={() => {
              if (!edit.title.trim()) { toast('اكتب عنوان المحاضرة', 'err'); return; }
              const l: Lecture = { ...edit, summary: (edit.summary as string[]).filter(Boolean), keyPoints: edit.keyPoints.filter(Boolean) };
              upsertLecture(l);
              toast('تم حفظ المحاضرة');
              setEdit(null);
            }}>حفظ</Button></>}>
          <div className="space-y-3">
            <Field label="عنوان المحاضرة"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="الترتيب"><Input type="number" value={edit.order} onChange={(e) => setEdit({ ...edit, order: Number(e.target.value) })} /></Field>
              <Field label="المدة (دقيقة)"><Input type="number" value={Math.round(edit.durationSec / 60)} onChange={(e) => setEdit({ ...edit, durationSec: Number(e.target.value) * 60 })} /></Field>
              <Field label="ملف الفيديو"><Select value={edit.video} onChange={(e) => setEdit({ ...edit, video: e.target.value })}>
                <option value="lesson-a">lesson-a</option><option value="lesson-b">lesson-b</option><option value="lesson-c">lesson-c</option>
              </Select></Field>
            </div>
            <Field label="ملخص المحاضرة (سطر لكل نقطة)"><Textarea value={(edit.summary as string[]).join('\n')} onChange={(e) => setEdit({ ...edit, summary: e.target.value.split('\n') })} /></Field>
            <Field label="أهم النقاط"><Textarea value={edit.keyPoints.join('\n')} onChange={(e) => setEdit({ ...edit, keyPoints: e.target.value.split('\n') })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ملزمة PDF" hint="اتركه فارغاً لعدم وجود ملزمة">
                <Input value={edit.pdf?.title ?? ''} onChange={(e) => setEdit({ ...edit, pdf: e.target.value ? { title: e.target.value, url: `/pdfs/${edit.courseId}-l${edit.order}.pdf`, pages: edit.pdf?.pages ?? 8 } : null })} placeholder="عنوان الملزمة" />
              </Field>
              <Field label="امتحان المحاضرة">
                <Select value={edit.examId ?? ''} onChange={(e) => setEdit({ ...edit, examId: e.target.value || null })}>
                  <option value="">بدون امتحان</option>
                  {db.exams.filter((x) => x.courseId === edit.courseId || !x.courseId).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                </Select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-4 border-t border-line pt-3">
              <Switch checked={edit.free} onChange={(v) => setEdit({ ...edit, free: v })} label="محاضرة مجانية (معاينة)" />
              <Switch checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} label="منشورة" />
              <Switch checked={edit.lockUntilExamPassed} onChange={(v) => setEdit({ ...edit, lockUntilExamPassed: v })} label="تُفتح بعد النجاح في الامتحان" />
            </div>
          </div>
        </Modal>
      )}

      <Confirm open={Boolean(del)} title="حذف المحاضرة" onCancel={() => setDel(null)} onConfirm={() => { if (del) { deleteLecture(del); toast('تم حذف المحاضرة'); } setDel(null); }} />
    </div>
  );
}
