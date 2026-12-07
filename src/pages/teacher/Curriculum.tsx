import { useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import {
  deleteGrade, deleteLesson, deleteSubject, deleteUnit,
  upsertGrade, upsertLesson, upsertSubject, upsertUnit,
} from '@/lib/actions';
import type { Grade, Subject, Unit } from '@/data/types';
import Icon from '@/components/Icon';
import { Badge, Button, Confirm, Field, Input, Modal, Select, useToast } from '@/components/ui';

const newId = (p: string) => `${p}-${Date.now().toString(36)}`;
const DAY = '—';

export default function CurriculumAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [gradeId, setGradeId] = useState(db.grades[0]?.id ?? '');
  const [termId, setTermId] = useState<'t1' | 't2'>('t1');
  const [grade, setGrade] = useState<Grade | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [unit, setUnit] = useState<{ subjectId: string; unit: Unit | null } | null>(null);
  const [lesson, setLesson] = useState<{ subjectId: string; unitId: string; id: string; title: string } | null>(null);
  const [del, setDel] = useState<{ kind: 'grade' | 'subject' | 'unit' | 'lesson'; gradeId: string; termId: 't1' | 't2'; subjectId?: string; unitId?: string; id: string; name: string } | null>(null);

  const current = db.grades.find((g) => g.id === gradeId) ?? db.grades[0];
  const term = current?.terms.find((t) => t.id === termId);

  const saveGrade = () => {
    if (!grade) return;
    upsertGrade({ ...grade, name: grade.name.trim() || grade.name, short: grade.short.trim() || grade.name });
    toast('تم حفظ الصف');
    setGrade(null);
  };

  const saveSubject = () => {
    if (!subject || !current) return;
    if (!subject.name.trim()) { toast('اكتب اسم المادة'); return; }
    upsertSubject(current.id, termId, subject);
    toast('تم حفظ المادة');
    setSubject(null);
  };

  const saveUnit = () => {
    if (!unit || !current) return;
    const value = unit.unit ?? { id: newId('un'), title: '', lessons: [] };
    if (!value.title.trim()) { toast('اكتب عنوان الوحدة'); return; }
    upsertUnit(current.id, termId, unit.subjectId, value);
    toast('تم حفظ الوحدة');
    setUnit(null);
  };

  const saveLesson = () => {
    if (!lesson || !current) return;
    if (!lesson.title.trim()) { toast('اكتب عنوان الدرس'); return; }
    upsertLesson(current.id, termId, lesson.subjectId, lesson.unitId, { id: lesson.id, title: lesson.title.trim() });
    toast('تم حفظ الدرس');
    setLesson(null);
  };

  if (!current) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الصفوف والمناهج</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">عدّل شجرة المنهج: الصفوف، المواد، الوحدات والدروس — تُحفظ فوراً في بيانات النسخة.</p>
        </div>
        <Button size="sm" onClick={() => setGrade({ id: newId('g'), name: '', short: '', stage: 'sec', tagline: '', terms: [{ id: 't1', name: 'الترم الأول', subjects: [] }, { id: 't2', name: 'الترم الثاني', subjects: [] }] })}>
          <Icon name="plus" className="h-4 w-4" /> صف جديد
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="الصف">
          <Select value={current.id} onChange={(e) => setGradeId(e.target.value)}>
            {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </Field>
        <Field label="الترم">
          <Select value={termId} onChange={(e) => setTermId(e.target.value as 't1' | 't2')}>
            {current.terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <div className="flex items-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setGrade({ ...current })}>تعديل بيانات الصف</Button>
          <Button variant="ghost" size="sm" onClick={() => setDel({ kind: 'grade', gradeId: current.id, termId, id: current.id, name: current.name })}>حذف</Button>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-[16px] text-ink">{current.name}</p>
            <p className="text-[11.5px] text-muted">{current.tagline || DAY}</p>
          </div>
          <Badge tone="navy">{(term?.subjects ?? []).length} مادة</Badge>
        </div>
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={() => setSubject({ id: newId('su'), name: '', branch: '', units: [] })}>
          <Icon name="plus" className="h-4 w-4" /> مادة جديدة
        </Button>
      </div>

      <div className="space-y-3">
        {(term?.subjects ?? []).map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-[15px] text-ink">{s.name}</p>
                <p className="text-[11px] text-muted">{s.branch || 'بدون فرع'} · {s.units.length} وحدة · {s.units.reduce((a, u) => a + u.lessons.length, 0)} درس</p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" onClick={() => setSubject({ ...s })}>تعديل</Button>
                <Button variant="ghost" size="sm" onClick={() => setUnit({ subjectId: s.id, unit: null })}>وحدة جديدة</Button>
                <Button variant="ghost" size="sm" onClick={() => setDel({ kind: 'subject', gradeId: current.id, termId, subjectId: s.id, id: s.id, name: s.name })}>حذف</Button>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {s.units.map((u) => (
                <div key={u.id} className="rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-ink">{u.title}</p>
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="sm" onClick={() => setUnit({ subjectId: s.id, unit: { ...u } })}>تعديل</Button>
                      <Button variant="ghost" size="sm" onClick={() => setLesson({ subjectId: s.id, unitId: u.id, id: newId('ls'), title: '' })}>درس جديد</Button>
                      <Button variant="ghost" size="sm" onClick={() => setDel({ kind: 'unit', gradeId: current.id, termId, subjectId: s.id, unitId: u.id, id: u.id, name: u.title })}>حذف</Button>
                    </div>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {u.lessons.map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-2 rounded-lg bg-sand/40 px-2.5 py-1.5 text-[11.5px] text-ink/75 dark:bg-navy-soft/20">
                        <span className="truncate">{l.title}</span>
                        <span className="flex items-center gap-1">
                          <button className="text-[11px] text-gold-deep" onClick={() => setLesson({ subjectId: s.id, unitId: u.id, id: l.id, title: l.title })}>تعديل</button>
                          <button className="text-[11px] text-danger" onClick={() => setDel({ kind: 'lesson', gradeId: current.id, termId, subjectId: s.id, unitId: u.id, id: l.id, name: l.title })}>حذف</button>
                        </span>
                      </li>
                    ))}
                    {!u.lessons.length && <li className="text-[11px] text-muted">لا دروس في هذه الوحدة.</li>}
                  </ul>
                </div>
              ))}
              {!s.units.length && <p className="text-[11.5px] text-muted">لا وحدات بعد.</p>}
            </div>
          </div>
        ))}
        {!(term?.subjects ?? []).length && <p className="text-[12px] text-muted">لا مواد في هذا الترم بعد.</p>}
      </div>

      <Modal open={Boolean(grade)} onClose={() => setGrade(null)} title={db.grades.some((g) => g.id === grade?.id) ? 'تعديل الصف' : 'صف جديد'}
        footer={<><Button variant="ghost" onClick={() => setGrade(null)}>إلغاء</Button><Button onClick={saveGrade}>حفظ</Button></>}>
        {grade && (
          <div className="space-y-3">
            <Field label="اسم الصف"><Input value={grade.name} onChange={(e) => setGrade({ ...grade, name: e.target.value })} placeholder="مثال: الأول الإعدادي" /></Field>
            <Field label="الاسم المختصر"><Input value={grade.short} onChange={(e) => setGrade({ ...grade, short: e.target.value })} placeholder="أولى إعدادي" /></Field>
            <Field label="المرحلة"><Select value={grade.stage} onChange={(e) => setGrade({ ...grade, stage: e.target.value as Grade['stage'] })}><option value="prep">إعدادي</option><option value="sec">ثانوي</option></Select></Field>
            <Field label="وصف مختصر"><Input value={grade.tagline} onChange={(e) => setGrade({ ...grade, tagline: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(subject)} onClose={() => setSubject(null)} title={term?.subjects.some((s) => s.id === subject?.id) ? 'تعديل المادة' : 'مادة جديدة'}
        footer={<><Button variant="ghost" onClick={() => setSubject(null)}>إلغاء</Button><Button onClick={saveSubject}>حفظ</Button></>}>
        {subject && (
          <div className="space-y-3">
            <Field label="اسم المادة"><Input value={subject.name} onChange={(e) => setSubject({ ...subject, name: e.target.value })} placeholder="التاريخ" /></Field>
            <Field label="الفرع"><Input value={subject.branch ?? ''} onChange={(e) => setSubject({ ...subject, branch: e.target.value })} placeholder="تاريخ مصر الحديث" /></Field>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(unit)} onClose={() => setUnit(null)} title={unit?.unit ? 'تعديل الوحدة' : 'وحدة جديدة'}
        footer={<><Button variant="ghost" onClick={() => setUnit(null)}>إلغاء</Button><Button onClick={saveUnit}>حفظ</Button></>}>
        {unit && (
          <Field label="عنوان الوحدة">
            <Input value={unit.unit?.title ?? ''} onChange={(e) => setUnit({ ...unit, unit: { id: unit.unit?.id ?? newId('un'), lessons: unit.unit?.lessons ?? [], title: e.target.value } })} placeholder="مصر الفرعونية" />
          </Field>
        )}
      </Modal>

      <Modal open={Boolean(lesson)} onClose={() => setLesson(null)} title="درس"
        footer={<><Button variant="ghost" onClick={() => setLesson(null)}>إلغاء</Button><Button onClick={saveLesson}>حفظ</Button></>}>
        {lesson && (
          <Field label="عنوان الدرس">
            <Input value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} placeholder="موقع مصر وأهميته" />
          </Field>
        )}
      </Modal>

      <Confirm open={Boolean(del)} title={`حذف ${del?.name ?? ''}`} desc="سيُحذف من شجرة المنهج في هذه النسخة التجريبية."
        onCancel={() => setDel(null)}
        onConfirm={() => {
          if (!del) return;
          if (del.kind === 'grade') {
            const res = deleteGrade(del.id);
            toast(res.message);
            if (res.ok) setGradeId(db.grades.find((g) => g.id !== del.id)?.id ?? '');
          } else if (del.kind === 'subject' && del.subjectId) deleteSubject(del.gradeId, del.termId, del.subjectId);
          else if (del.kind === 'unit' && del.subjectId && del.unitId) deleteUnit(del.gradeId, del.termId, del.subjectId, del.unitId);
          else if (del.kind === 'lesson' && del.subjectId && del.unitId) deleteLesson(del.gradeId, del.termId, del.subjectId, del.unitId, del.id);
          if (del.kind !== 'grade') toast('تم الحذف');
          setDel(null);
        }} />
    </div>
  );
}
