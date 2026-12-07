import { useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { deleteCenterStudent, linkCenterToPlatform, saveAttendance, saveGroupSlots, upsertCenterStudent } from '@/lib/actions';
import { gradeName } from '@/lib/selectors';
import { fmtDate, fmtMoney } from '@/lib/format';
import type { CenterGroup, CenterStudent, GradeId } from '@/data/types';
import Icon from '@/components/Icon';
import { Badge, Button, Confirm, Field, Input, Modal, Select, Tabs, cn, useToast } from '@/components/ui';

const today = () => new Date().toISOString().slice(0, 10);
const newId = (p: string) => `${p}-${Date.now().toString(36)}`;

export default function CenterAdmin() {
  const db = useSyncExternalStore(subscribe, getDB);
  const toast = useToast();
  const [groupId, setGroupId] = useState(db.groups[0]?.id ?? '');
  const [tab, setTab] = useState('roster');
  const [date, setDate] = useState(today());
  const [marks, setMarks] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [add, setAdd] = useState<CenterStudent | null>(null);
  const [editGroup, setEditGroup] = useState<CenterGroup | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const group = db.groups.find((g) => g.id === groupId);
  const roster = db.centerStudents.filter((s) => s.groupId === groupId);
  const existing = db.attendance.find((a) => a.groupId === groupId && a.date === date);
  const token = `QR-${groupId}-${date.replace(/-/g, '')}`;

  const mark = (id: string) => marks[id] ?? existing?.entries.find((e) => e.studentId === id)?.status ?? 'present';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">السنتر</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">مجموعات السنتر، الحضور بكود QR، وربط الطلاب بحسابات المنصة.</p>
        </div>
        <Button size="sm" onClick={() => setAdd({ id: newId('cs'), name: '', phone: '', parentPhone: '', gradeId: (group?.gradeId ?? 'sec3') as GradeId, groupId, platformUserId: null, paidUntil: new Date(Date.now() + 30 * 86400000).toISOString(), joinedAt: new Date().toISOString() })}>
          <Icon name="plus" className="h-4 w-4" /> طالب سنتر
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {db.groups.map((g) => (
          <button key={g.id} onClick={() => setGroupId(g.id)} className={cn('card p-4 text-start transition-colors', g.id === groupId ? 'border-gold' : 'hover:border-gold/40')}>
            <p className="font-display text-[15px] text-ink">{g.name}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{gradeName(db, g.gradeId)} · {g.room}</p>
            <p className="mt-1 text-[11px] text-ink/60">{g.slots.map((s) => `${s.day} ${s.time}`).join(' · ')}</p>
            <div className="mt-2 flex items-center justify-between">
              <Badge tone="navy">{db.centerStudents.filter((s) => s.groupId === g.id).length} طالب</Badge>
              <span className="text-[10.5px] text-muted">{g.id === groupId ? 'المجموعة الحالية' : 'اضغط للاختيار'}</span>
            </div>
          </button>
        ))}
      </div>

      {group && (
        <div className="card flex flex-wrap items-center justify-between gap-2 p-3">
          <p className="text-[11.5px] text-ink/70">
            مواعيد {group.name}: {group.slots.length ? group.slots.map((s) => `${s.day} ${s.time}`).join(' · ') : 'لا مواعيد مسجلة'}
          </p>
          <Button size="sm" variant="outline" onClick={() => setEditGroup({ ...group, slots: group.slots.map((s) => ({ ...s })) })}>
            <Icon name="calendar" className="h-4 w-4" /> تعديل المواعيد
          </Button>
        </div>
      )}

      {group && (
        <>
          <Tabs tabs={[{ id: 'roster', label: 'كشف الطلاب', count: roster.length }, { id: 'attendance', label: 'الحضور والغياب' }, { id: 'payments', label: 'الاشتراكات والدفع' }]} active={tab} onChange={setTab} />

          {tab === 'roster' && (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>الطالب</th><th>الصف</th><th>الهاتف</th><th>ولي الأمر</th><th>حساب المنصة</th><th>مدفوع حتى</th><th></th></tr></thead>
                <tbody>
                  {roster.map((s) => {
                    const linked = db.users.find((u) => u.id === s.platformUserId);
                    return (
                      <tr key={s.id}>
                        <td className="font-semibold text-ink/85">{s.name}</td>
                        <td className="text-ink/60">{gradeName(db, s.gradeId)}</td>
                        <td className="text-ink/60" dir="ltr">{s.phone}</td>
                        <td className="text-ink/60" dir="ltr">{s.parentPhone}</td>
                        <td>
                          <Select value={s.platformUserId ?? ''} onChange={(e) => { linkCenterToPlatform(s.id, e.target.value || null); toast(e.target.value ? 'تم الربط بحساب المنصة' : 'تم إلغاء الربط'); }} className="min-w-[160px] py-1 text-[11.5px]">
                            <option value="">غير مرتبط</option>
                            {db.users.filter((u) => u.role === 'student').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </Select>
                          {linked && <p className="mt-0.5 text-[10px] text-ok">مرتبط بـ {linked.name}</p>}
                        </td>
                        <td className={cn('text-[11.5px]', new Date(s.paidUntil) > new Date() ? 'text-ok' : 'text-danger')}>{fmtDate(s.paidUntil)}</td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button className="btn-ghost btn-sm" onClick={() => setAdd(s)}><Icon name="edit" className="h-3.5 w-3.5" /></button>
                            <button className="btn-ghost btn-sm text-danger" onClick={() => setDel(s.id)}><Icon name="trash" className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!roster.length && <p className="px-4 py-8 text-center text-[12.5px] text-muted">لا طلاب في هذه المجموعة.</p>}
            </div>
          )}

          {tab === 'attendance' && (
            <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
              <div className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-[15px] text-ink">تحضير يوم {fmtDate(date)}</p>
                  <Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setMarks({}); }} className="w-auto" />
                </div>
                <div className="mt-3 space-y-1.5">
                  {roster.map((s) => {
                    const status = mark(s.id);
                    return (
                      <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5">
                        <span className="truncate text-[12.5px] text-ink/80">{s.name}</span>
                        <div className="flex gap-1">
                          {([['present', 'حاضر'], ['late', 'متأخر'], ['absent', 'غائب']] as const).map(([k, label]) => (
                            <button key={k} onClick={() => setMarks({ ...marks, [s.id]: k })}
                              className={cn('rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
                                status === k ? (k === 'present' ? 'bg-ok text-white' : k === 'late' ? 'bg-warn text-white' : 'bg-danger text-white') : 'bg-sand text-ink/50 hover:bg-sand/70')}>
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Button className="mt-3" onClick={() => {
                  saveAttendance(groupId, date, roster.map((s) => ({ studentId: s.id, status: mark(s.id) })));
                  setMarks({});
                  toast('تم حفظ التحضير');
                }}>حفظ التحضير</Button>
              </div>
              <div className="card p-5">
                <p className="font-display text-[15px] text-ink">كود حضور الحصة</p>
                <p className="mt-1 text-[11.5px] text-ink/60">اعرض هذا الكود على شاشة السنتر ليتحقق الطالب من حضوره.</p>
                <div className="mt-3 grid place-items-center rounded-xl border border-dashed border-gold/40 bg-gold/[0.04] p-4">
                  <Icon name="qr" className="h-20 w-20 text-gold-deep" />
                  <p className="mt-2 font-mono text-[11.5px] text-ink/70" dir="ltr">{token}</p>
                </div>
                <p className="mt-2 text-[10.5px] text-muted">الكود محلي وتجريبي — لا يتصل بأي خدمة تحقق خارجية.</p>
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-[12px] font-bold text-ink/70">آخر التحضيرات</p>
                  {db.attendance.filter((a) => a.groupId === groupId).slice(0, 4).map((a) => (
                    <div key={a.id} className="mt-1 flex items-center justify-between text-[11.5px]">
                      <span className="text-ink/60">{fmtDate(a.date)}</span>
                      <span className="text-ok">{a.entries.filter((e) => e.status === 'present').length} حاضر</span>
                      <span className="text-warn">{a.entries.filter((e) => e.status === 'late').length} متأخر</span>
                      <span className="text-danger">{a.entries.filter((e) => e.status === 'absent').length} غائب</span>
                    </div>
                  ))}
                  {!db.attendance.some((a) => a.groupId === groupId) && <p className="mt-1 text-[11px] text-muted">لا سجلات بعد.</p>}
                </div>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>الطالب</th><th>مدفوع حتى</th><th>الحالة</th><th>قيمة الشهر</th><th>ربط المنصة</th></tr></thead>
                <tbody>
                  {roster.map((s) => {
                    const live = new Date(s.paidUntil) > new Date();
                    return (
                      <tr key={s.id}>
                        <td className="font-semibold text-ink/85">{s.name}</td>
                        <td className="text-ink/60">{fmtDate(s.paidUntil)}</td>
                        <td><Badge tone={live ? 'ok' : 'danger'}>{live ? 'مدفوع' : 'متأخر'}</Badge></td>
                        <td>{fmtMoney(200)}</td>
                        <td className="text-ink/60">{s.platformUserId ? <Badge tone="navy">مرتبط</Badge> : 'غير مرتبط'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="px-4 py-3 text-[11px] text-muted">الدفع في السنتر يُسجَّل يدوياً في النسخة التجريبية؛ لا يوجد تحصيل إلكتروني.</p>
            </div>
          )}
        </>
      )}

      {add && (
        <Modal open onClose={() => setAdd(null)} title={db.centerStudents.some((s) => s.id === add.id) ? 'تعديل طالب سنتر' : 'طالب سنتر جديد'}
          footer={<><Button variant="ghost" onClick={() => setAdd(null)}>إلغاء</Button>
            <Button onClick={() => {
              if (!add.name.trim() || !add.phone.trim()) { toast('الاسم والهاتف مطلوبان', 'err'); return; }
              upsertCenterStudent({ ...add, groupId });
              toast('تم الحفظ');
              setAdd(null);
            }}>حفظ</Button></>}>
          <div className="space-y-3">
            <Field label="الاسم"><Input value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="الهاتف"><Input value={add.phone} onChange={(e) => setAdd({ ...add, phone: e.target.value })} dir="ltr" /></Field>
              <Field label="هاتف ولي الأمر"><Input value={add.parentPhone} onChange={(e) => setAdd({ ...add, parentPhone: e.target.value })} dir="ltr" /></Field>
              <Field label="الصف"><Select value={add.gradeId} onChange={(e) => setAdd({ ...add, gradeId: e.target.value as GradeId })}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
              <Field label="المجموعة"><Select value={add.groupId} onChange={(e) => setAdd({ ...add, groupId: e.target.value })}>{db.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
            </div>
            <Field label="مدفوع حتى"><Input type="date" value={add.paidUntil.slice(0, 10)} onChange={(e) => setAdd({ ...add, paidUntil: new Date(e.target.value).toISOString() })} /></Field>
          </div>
        </Modal>
      )}

      <Modal open={Boolean(editGroup)} onClose={() => setEditGroup(null)} title="مواعيد المجموعة"
        footer={<><Button variant="ghost" onClick={() => setEditGroup(null)}>إلغاء</Button>
          <Button onClick={() => {
            if (!editGroup) return;
            saveGroupSlots(editGroup.id, editGroup.slots.filter((s) => s.time.trim()));
            toast('تم حفظ المواعيد');
            setEditGroup(null);
          }}>حفظ</Button></>}>
        {editGroup && (
          <div className="space-y-3">
            <Field label="اسم المجموعة"><Input value={editGroup.name} onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })} /></Field>
            <Field label="القاعة"><Input value={editGroup.room} onChange={(e) => setEditGroup({ ...editGroup, room: e.target.value })} /></Field>
            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-ink/80">المواعيد الأسبوعية</p>
              <div className="space-y-2">
                {editGroup.slots.map((slot, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Select value={slot.day} onChange={(e) => {
                      const next = editGroup.slots.map((x, j) => (j === i ? { ...x, day: e.target.value } : x));
                      setEditGroup({ ...editGroup, slots: next });
                    }} className="w-28">
                      {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </Select>
                    <Input value={slot.time} placeholder="5:00 م" onChange={(e) => {
                      const next = editGroup.slots.map((x, j) => (j === i ? { ...x, time: e.target.value } : x));
                      setEditGroup({ ...editGroup, slots: next });
                    }} />
                    <Button variant="ghost" size="sm" onClick={() => setEditGroup({ ...editGroup, slots: editGroup.slots.filter((_, j) => j !== i) })}>
                      <Icon name="trash" className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {!editGroup.slots.length && <p className="text-[11.5px] text-muted">لا مواعيد — أضف موعداً.</p>}
              </div>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setEditGroup({ ...editGroup, slots: [...editGroup.slots, { day: 'السبت', time: '' }] })}>
                <Icon name="plus" className="h-4 w-4" /> موعد جديد
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Confirm open={Boolean(del)} title="حذف طالب من السنتر" onCancel={() => setDel(null)} onConfirm={() => { if (del) { deleteCenterStudent(del); toast('تم الحذف'); } setDel(null); }} />
    </div>
  );
}
