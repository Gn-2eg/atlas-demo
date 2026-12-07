import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { hasLectureAccess, courseOf } from '@/lib/selectors';
import { submitHomework } from '@/lib/actions';
import { fmtDate } from '@/lib/format';
import Icon from '@/components/Icon';
import { Badge, Button, EmptyState, Field, Modal, Progress, Textarea, useToast } from '@/components/ui';

export default function HomeworkPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState('');

  if (!user) return null;

  const rows = db.lectures
    .filter((l) => l.published && l.homework)
    .map((l) => {
      const hw = db.homeworks.find((h) => h.lectureId === l.id && h.studentId === user.id);
      const course = courseOf(db, l.courseId);
      return { lecture: l, course, hw, access: hasLectureAccess(db, user.id, l) };
    })
    .filter((r) => r.access)
    .sort((a, b) => (a.hw?.submittedAt ? 1 : 0) - (b.hw?.submittedAt ? 1 : 0) || a.lecture.order - b.lecture.order);

  const done = rows.filter((r) => r.hw?.submittedAt).length;
  const pct = rows.length ? Math.round((done / rows.length) * 100) : 0;
  const active = rows.find((r) => r.lecture.id === openId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">واجباتي</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">كل واجبات المحاضرات في مكان واحد — سلّم الواجب من هنا أو من صفحة المحاضرة.</p>
        </div>
        <div className="w-full max-w-[220px]">
          <div className="flex items-center justify-between text-[11.5px] text-muted"><span>تم التسليم</span><span>{done} من {rows.length}</span></div>
          <div className="mt-1.5"><Progress value={pct} /></div>
        </div>
      </div>

      {!rows.length && <EmptyState icon="file" title="لا واجبات متاحة" desc="ستظهر الواجبات هنا بعد الاشتراك في كورس فيه واجبات." action={<Link to="/app/courses" className="btn-primary btn-sm">كورساتي</Link>} />}

      <div className="space-y-2.5">
        {rows.map(({ lecture, course, hw }) => {
          const submitted = Boolean(hw?.submittedAt);
          return (
            <div key={lecture.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{lecture.homework?.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">{course?.title} · محاضرة {lecture.order}: {lecture.title}</p>
                  <p className="mt-1 text-[11px] text-ink/60">{lecture.homework?.instructions}</p>
                  <p className="mt-1 text-[10.5px] text-muted">الموعد: {fmtDate(lecture.homework?.dueAt ?? '')}</p>
                </div>
                <div className="flex items-center gap-2">
                  {hw?.grade != null ? <Badge tone="ok">تم التصحيح · {hw.grade}/10</Badge>
                    : submitted ? <Badge tone="navy">تم التسليم</Badge>
                      : <Badge tone="warn">لم يُسلَّم</Badge>}
                  <Button size="sm" variant={submitted ? 'outline' : 'primary'} onClick={() => { setOpenId(lecture.id); setText(hw?.text ?? ''); }}>
                    {submitted ? 'عرض / تعديل' : 'تسليم'}
                  </Button>
                  <Link to={`/app/lecture/${lecture.id}`} className="btn-ghost btn-sm">المحاضرة</Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={Boolean(active)} onClose={() => setOpenId(null)} title="تسليم الواجب"
        footer={<><Button variant="ghost" onClick={() => setOpenId(null)}>إلغاء</Button>
          <Button onClick={() => {
            if (!active) return;
            if (text.trim().length < 10) { toast('اكتب إجابة من 10 أحرف على الأقل'); return; }
            submitHomework(user.id, active.lecture.id, text.trim());
            toast('تم تسليم الواجب +10 XP');
            setOpenId(null);
          }}><Icon name="check" className="h-4 w-4" /> تسليم</Button></>}>
        {active && (
          <div className="space-y-3">
            <div className="rounded-xl bg-sand/50 p-3 text-[11.5px] leading-6 text-ink/70 dark:bg-navy-soft/20">
              <p className="font-semibold text-ink">{active.lecture.homework?.title}</p>
              <p className="mt-1">{active.lecture.homework?.instructions}</p>
            </div>
            <Field label="إجابتك"><Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب إجابتك هنا…" /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
