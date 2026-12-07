import { beforeEach, describe, expect, it } from 'vitest';
import { getDB, resetDemo } from '@/lib/db';
import { activateCode, checkAnswer, deleteGrade, gradeAttempt, purchase, saveGroupSlots, upsertLesson } from '@/lib/actions';
import { hasCourseAccess, hasLectureAccess, lecturePrice, subsOf, walletBalance } from '@/lib/selectors';
import type { Question } from '@/data/types';

const STUDENT = 'u-student';

const mcq = (correct: string): Question => ({
  id: 'q-test-1', type: 'mcq', text: 'سؤال', options: [{ id: 'a', text: 'أ' }, { id: 'b', text: 'ب' }],
  correct, explanation: '', points: 2, difficulty: 'easy', gradeId: 'sec3', subject: 'التاريخ', tags: [],
});
const tf = (correct: string): Question => ({
  id: 'q-test-2', type: 'truefalse', text: 'سؤال', options: [{ id: 'true', text: 'صح' }, { id: 'false', text: 'خطأ' }],
  correct, explanation: '', points: 1, difficulty: 'easy', gradeId: 'sec3', subject: 'التاريخ', tags: [],
});
const essay: Question = {
  id: 'q-test-3', type: 'essay', text: 'اشرح', correct: '', explanation: '', points: 5,
  difficulty: 'hard', gradeId: 'sec3', subject: 'التاريخ', tags: [],
};
const mapQ: Question = {
  id: 'q-test-4', type: 'map', text: 'حدد', correct: 'cairo', explanation: '', points: 2,
  difficulty: 'medium', gradeId: 'sec3', subject: 'الجغرافيا', mapKind: 'egypt', tags: [],
};

beforeEach(() => {
  localStorage.clear();
  resetDemo();
});

describe('تصحيح الإجابات', () => {
  it('يقبل الاختيار الصحيح ويرفض الخطأ', () => {
    const q = mcq('a');
    expect(checkAnswer(q, 'a')).toBe(true);
    expect(checkAnswer(q, 'b')).toBe(false);
    expect(checkAnswer(q, '')).toBe(false);
  });

  it('يصحح صح/خطأ وخريطة', () => {
    expect(checkAnswer(tf('true'), 'true')).toBe(true);
    expect(checkAnswer(tf('true'), 'false')).toBe(false);
    expect(checkAnswer(mapQ, 'cairo')).toBe(true);
    expect(checkAnswer(mapQ, 'giza')).toBe(false);
  });

  it('يحسب الدرجة والمجموع ويترك المقالي بانتظار التصحيح', () => {
    const questions = [mcq('a'), tf('true'), essay];
    const { score, maxScore, records } = gradeAttempt(
      { id: 'ex-test' } as never,
      questions,
      { 'q-test-1': { questionId: 'q-test-1', value: 'a' }, 'q-test-2': { questionId: 'q-test-2', value: 'false' }, 'q-test-3': { questionId: 'q-test-3', value: 'إجابة' } },
    );
    expect(score).toBe(2);
    expect(maxScore).toBe(8);
    expect(records['q-test-1'].correct).toBe(true);
    expect(records['q-test-2'].correct).toBe(false);
    expect(records['q-test-3'].graded).toBe(false);
  });
});

describe('الدفع التجريبي', () => {
  it('يفعّل الاشتراك ويصدر إيصالاً', () => {
    const before = getDB().subscriptions.length;
    const res = purchase({
      userId: STUDENT,
      items: [{ kind: 'course', targetId: 'c-sec3-geo-t1', label: 'كورس جغرافيا', amount: 330 }],
      method: 'fawry',
    });
    expect(res.ok).toBe(true);
    expect(res.total).toBe(330);
    expect(res.receiptNo).toMatch(/^ATL-2026-/);
    const db = getDB();
    expect(db.subscriptions.length).toBe(before + 1);
    expect(db.transactions[0].total).toBe(330);
    expect(subsOf(db, STUDENT).some((s) => s.targetId === 'c-sec3-geo-t1')).toBe(true);
    expect(hasCourseAccess(db, STUDENT, 'c-sec3-geo-t1')).toBe(true);
  });

  it('يطبّق الكوبون على الإجمالي', () => {
    const res = purchase({
      userId: STUDENT,
      items: [{ kind: 'course', targetId: 'c-sec3-geo-t1', label: 'كورس', amount: 400 }],
      method: 'fawry',
      couponCode: 'ATLAS10',
    });
    expect(res.ok).toBe(true);
    expect(res.total).toBe(360);
    expect(getDB().coupons.find((c) => c.code === 'ATLAS10')!.used).toBe(38);
  });

  it('يرفض كوبوناً غير صالح', () => {
    const res = purchase({ userId: STUDENT, items: [{ kind: 'term', targetId: null, label: 'ترم', amount: 600 }], method: 'fawry', couponCode: 'NOPE' });
    expect(res.ok).toBe(false);
    expect(getDB().transactions.length).toBe(4);
  });

  it('يرفض الشراء من المحفظة عند نقص الرصيد', () => {
    const res = purchase({ userId: STUDENT, items: [{ kind: 'year', targetId: null, label: 'سنة', amount: 999999 }], method: 'wallet' });
    expect(res.ok).toBe(false);
    expect(res.message).toContain('رصيد');
  });

  it('يخصم من المحفظة ويضيف الحركة', () => {
    const before = walletBalance(getDB(), STUDENT);
    const res = purchase({ userId: STUDENT, items: [{ kind: 'course', targetId: 'c-sec3-geo-t1', label: 'كورس', amount: 100 }], method: 'wallet' });
    expect(res.ok).toBe(true);
    expect(walletBalance(getDB(), STUDENT)).toBe(before - 100);
  });
});

describe('أكواد التفعيل', () => {
  it('يفعّل كود كورس مرة واحدة فقط', () => {
    const first = activateCode(STUDENT, 'atlas-geo-8814');
    expect(first.ok).toBe(true);
    const db = getDB();
    expect(subsOf(db, STUDENT).some((s) => s.targetId === 'c-sec3-geo-t1' && s.source === 'code')).toBe(true);
    const second = activateCode(STUDENT, 'ATLAS-GEO-8814');
    expect(second.ok).toBe(false);
    expect(second.message).toContain('مستخدم');
  });

  it('يشحن المحفظة بكود الرصيد ويرفض الكود المجهول', () => {
    const before = walletBalance(getDB(), STUDENT);
    expect(activateCode(STUDENT, 'ATLAS-WALLET-500').ok).toBe(true);
    expect(walletBalance(getDB(), STUDENT)).toBe(before + 500);
    expect(activateCode(STUDENT, 'ATLAS-NOT-A-CODE').ok).toBe(false);
  });
});

describe('بيانات العرض', () => {
  it('إعادة الضبط ترجع البيانات الأصلية', () => {
    purchase({ userId: STUDENT, items: [{ kind: 'course', targetId: 'c-sec3-geo-t1', label: 'كورس', amount: 330 }], method: 'fawry' });
    expect(getDB().transactions.length).toBe(5);
    resetDemo();
    const db = getDB();
    expect(db.transactions.length).toBe(4);
    expect(db.courses.length).toBe(11);
    expect(db.lectures.length).toBe(29);
    expect(db.questions.length).toBe(104);
    expect(db.users.filter((u) => u.role === 'student').length).toBe(3);
  });
});

describe('شراء محاضرة منفردة', () => {
  it('سعر المحاضرة مشتق من سعر الكورس وعدد محاضراته', () => {
    const db = getDB();
    const lecture = db.lectures.find((l) => !l.free)!;
    const price = lecturePrice(db, lecture);
    expect(price).toBeGreaterThan(0);
    expect(price % 5).toBe(0);
  });

  it('شراء محاضرة واحدة يفتحها دون فتح الكورس كله', () => {
    const db = getDB();
    const lecture = db.lectures.find((l) => !l.free)!;
    const other = db.lectures.find((l) => !l.free && l.courseId !== lecture.courseId)!;
    const withoutSubs = { ...db, subscriptions: [] };
    expect(hasLectureAccess(withoutSubs, STUDENT, lecture)).toBe(false);

    const res = purchase({
      userId: STUDENT,
      items: [{ kind: 'lecture', targetId: lecture.id, label: 'محاضرة', amount: lecturePrice(db, lecture) }],
      method: 'fawry',
    });
    expect(res.ok).toBe(true);

    const after = getDB();
    const onlyLectureSub = { ...after, subscriptions: after.subscriptions.filter((s) => s.kind === 'lecture') };
    expect(onlyLectureSub.subscriptions.some((s) => s.targetId === lecture.id)).toBe(true);
    expect(hasLectureAccess(onlyLectureSub, STUDENT, lecture)).toBe(true);
    expect(hasLectureAccess(onlyLectureSub, STUDENT, other)).toBe(false);
  });
});

describe('شجرة المنهج', () => {
  it('يضيف درساً إلى وحدة قائمة', () => {
    const db = getDB();
    const grade = db.grades[0];
    const subject = grade.terms[0].subjects[0];
    const unit = subject.units[0];
    const before = unit.lessons.length;
    upsertLesson(grade.id, 't1', subject.id, unit.id, { id: 'ls-test', title: 'درس اختباري' });
    const after = getDB().grades.find((g) => g.id === grade.id)!.terms[0].subjects[0].units[0];
    expect(after.lessons.length).toBe(before + 1);
    expect(after.lessons.some((l) => l.id === 'ls-test')).toBe(true);
  });

  it('يرفض حذف صف عليه طلاب', () => {
    const db = getDB();
    const gradeWithStudents = db.grades.find((g) => db.users.some((u) => u.gradeId === g.id))!;
    const res = deleteGrade(gradeWithStudents.id);
    expect(res.ok).toBe(false);
    expect(getDB().grades.some((g) => g.id === gradeWithStudents.id)).toBe(true);
  });
});

describe('مواعيد السنتر', () => {
  it('يحفظ مواعيد المجموعة', () => {
    const db = getDB();
    const group = db.groups[0];
    saveGroupSlots(group.id, [{ day: 'الأحد', time: '6:30 م' }]);
    const after = getDB().groups.find((g) => g.id === group.id)!;
    expect(after.slots).toHaveLength(1);
    expect(after.slots[0].time).toBe('6:30 م');
  });
});
