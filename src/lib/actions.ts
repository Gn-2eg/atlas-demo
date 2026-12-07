import type { AnswerRecord, Attempt, DB, Exam, GradeId, PayMethod, Question, Settings, SubKind, TermId, User } from '@/data/types';
import { getDB, mutate } from './db';

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function log(d: DB, actorId: string, actorName: string, action: string, detail: string, kind: DB['activity'][number]['kind']) {
  d.activity.unshift({ id: uid('a'), at: now(), actorId, actorName, action, detail, kind });
  d.activity = d.activity.slice(0, 200);
}

export function addXp(userId: string, amount: number) {
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (u) u.xp += amount;
  });
}

function grantBadge(d: DB, userId: string, achievementId: string) {
  if (d.badges.some((b) => b.userId === userId && b.achievementId === achievementId)) return;
  d.badges.push({ userId, achievementId, at: now() });
  const def = [
    { id: 'ach-first-lecture', xp: 50 }, { id: 'ach-first-exam', xp: 50 }, { id: 'ach-perfect', xp: 120 },
  ].find((a) => a.id === achievementId);
  const u = d.users.find((x) => x.id === userId);
  if (def && u) u.xp += def.xp;
}

export interface PurchaseItem { kind: SubKind | 'wallet'; targetId: string | null; label: string; amount: number; days?: number }

export function purchase(opts: {
  userId: string; items: PurchaseItem[]; method: PayMethod; couponCode?: string; codeValue?: string;
}): { ok: boolean; message: string; total?: number; receiptNo?: string } {
  const db = getDB();
  const user = db.users.find((u) => u.id === opts.userId);
  if (!user) return { ok: false, message: 'الحساب غير موجود.' };
  const subtotal = opts.items.reduce((a, b) => a + b.amount, 0);
  let discount = 0;
  let couponLabel: string | undefined;
  if (opts.couponCode) {
    const coupon = db.coupons.find((c) => c.code.toLowerCase() === opts.couponCode!.trim().toLowerCase());
    if (!coupon || !coupon.active) return { ok: false, message: 'الكوبون غير صحيح أو غير مفعّل.' };
    if (coupon.used >= coupon.usageLimit) return { ok: false, message: 'انتهى حد استخدام هذا الكوبون.' };
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return { ok: false, message: 'انتهت صلاحية الكوبون.' };
    discount = Math.round((subtotal * coupon.percent) / 100);
    couponLabel = coupon.code;
  }
  const total = subtotal - discount;
  const balance = db.walletEntries.filter((w) => w.studentId === user.id).reduce((a, b) => a + b.amount, 0);
  if (opts.method === 'wallet' && balance < total) return { ok: false, message: 'رصيد المحفظة لا يكفي. اشحن المحفظة أولاً.' };
  if (opts.method === 'center-code' && !opts.codeValue) return { ok: false, message: 'أدخل كود السنتر.' };

  const receiptNo = `ATL-2026-${String(100000 + db.transactions.length * 7).slice(0, 6)}`;
  mutate((d) => {
    d.transactions.unshift({
      id: uid('trx'), studentId: user.id, items: opts.items.map((i) => ({ label: i.label, amount: i.amount })),
      discount, total, method: opts.method, couponCode: couponLabel, codeValue: opts.codeValue,
      createdAt: now(), status: 'paid', receiptNo,
    });
    if (opts.method === 'wallet') {
      d.walletEntries.unshift({ id: uid('w'), studentId: user.id, amount: -total, label: `شراء: ${opts.items.map((i) => i.label).join('، ')}`, at: now() });
    }
    if (couponLabel) {
      const c = d.coupons.find((x) => x.code === couponLabel);
      if (c) c.used += 1;
    }
    opts.items.forEach((item) => {
      if (item.kind === 'wallet') {
        d.walletEntries.unshift({ id: uid('w'), studentId: user.id, amount: item.amount, label: 'شحن محفظة تجريبي', at: now() });
        return;
      }
      const days = item.days ?? (item.kind === 'monthly' ? 30 : item.kind === 'term' ? 120 : item.kind === 'year' ? 365 : 400);
      const end = new Date(Date.now() + days * 86400000).toISOString();
      d.subscriptions.unshift({
        id: uid('sub'), studentId: user.id, kind: item.kind, targetId: item.targetId, label: item.label,
        startAt: now(), endAt: end, active: true, price: item.amount, source: 'purchase',
      });
    });
    d.notifications.unshift({
      id: uid('n'), title: 'تم تفعيل الاشتراك', body: `تم تفعيل ${opts.items.map((i) => i.label).join('، ')} بنجاح. المحتوى متاح الآن.`,
      type: 'billing', audience: 'student', studentId: user.id, createdAt: now(), readBy: [],
    });
    log(d, user.id, user.name, 'شراء اشتراك', `${opts.items.map((i) => i.label).join('، ')} — ${total} جنيه (${opts.method})`, 'money');
  });
  return { ok: true, message: 'تم الدفع التجريبي وتفعيل المحتوى.', total, receiptNo };
}

export function activateCode(userId: string, code: string): { ok: boolean; message: string } {
  const db = getDB();
  const found = db.codes.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
  if (!found) return { ok: false, message: 'الكود غير موجود.' };
  if (found.usedBy) return { ok: false, message: 'هذا الكود مستخدم بالفعل.' };
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, message: 'الحساب غير موجود.' };
  mutate((d) => {
    const c = d.codes.find((x) => x.id === found.id)!;
    c.usedBy = userId;
    c.usedAt = now();
    if (c.kind === 'wallet') {
      d.walletEntries.unshift({ id: uid('w'), studentId: userId, amount: c.value, label: `كود محفظة ${c.code}`, at: now() });
    } else {
      const days = c.kind === 'term' ? 120 : c.kind === 'year' ? 365 : 400;
      d.subscriptions.unshift({
        id: uid('sub'), studentId: userId, kind: c.kind, targetId: c.targetId,
        label: c.kind === 'course' ? d.courses.find((x) => x.id === c.targetId)?.title ?? 'كورس' : `اشتراك ${c.kind === 'term' ? 'الترم' : 'السنة'}`,
        startAt: now(), endAt: new Date(Date.now() + days * 86400000).toISOString(), active: true, price: c.value, source: 'code',
      });
    }
    log(d, userId, user.name, 'فعّل كوداً', c.code, 'money');
  });
  return { ok: true, message: found.kind === 'wallet' ? 'تم شحن المحفظة بالكود.' : 'تم تفعيل الاشتراك بالكود.' };
}

export function savePosition(userId: string, lectureId: string, positionSec: number, durationSec: number) {
  mutate((d) => {
    const p = d.progress.find((x) => x.studentId === userId && x.lectureId === lectureId);
    const done = positionSec >= durationSec * 0.95;
    if (p) {
      p.positionSec = Math.max(p.positionSec, Math.floor(positionSec));
      p.updatedAt = now();
      if (done && !p.completed) {
        p.completed = true;
        p.completedAt = now();
      }
    } else {
      d.progress.push({ studentId: userId, lectureId, positionSec: Math.floor(positionSec), completed: done, completedAt: done ? now() : null, updatedAt: now() });
    }
  });
}

export function completeLecture(userId: string, lectureId: string) {
  const db = getDB();
  const lecture = db.lectures.find((l) => l.id === lectureId);
  mutate((d) => {
    const p = d.progress.find((x) => x.studentId === userId && x.lectureId === lectureId);
    if (p) {
      p.completed = true;
      p.completedAt = now();
      p.positionSec = lecture?.durationSec ?? p.positionSec;
      p.updatedAt = now();
    } else {
      d.progress.push({ studentId: userId, lectureId, positionSec: lecture?.durationSec ?? 0, completed: true, completedAt: now(), updatedAt: now() });
    }
    const u = d.users.find((x) => x.id === userId);
    if (u) u.xp += 20;
    grantBadge(d, userId, 'ach-first-lecture');
    log(d, userId, u?.name ?? 'طالب', 'أكمل محاضرة', lecture?.title ?? lectureId, 'content');
  });
}

export function submitHomework(userId: string, lectureId: string, text: string) {
  mutate((d) => {
    const hw = d.homeworks.find((h) => h.lectureId === lectureId && h.studentId === userId);
    if (hw) {
      hw.text = text;
      hw.submittedAt = now();
    } else {
      d.homeworks.push({ id: uid('hw'), lectureId, studentId: userId, submittedAt: now(), grade: null, text });
    }
    const u = d.users.find((x) => x.id === userId);
    if (u) u.xp += 10;
    log(d, userId, u?.name ?? 'طالب', 'سلّم واجباً', lectureId, 'content');
  });
}

export function gradeHomework(homeworkId: string, grade: number) {
  mutate((d) => {
    const hw = d.homeworks.find((h) => h.id === homeworkId);
    if (hw) hw.grade = grade;
  });
}

export function checkAnswer(q: Question, value: string): boolean {
  if (!value) return false;
  if (q.type === 'truefalse') return value === q.correct;
  return value === q.correct;
}

export function gradeAttempt(_exam: Exam, questions: Question[], answers: Record<string, AnswerRecord>) {
  let score = 0;
  let maxScore = 0;
  const records: Record<string, AnswerRecord> = {};
  questions.forEach((q) => {
    maxScore += q.points;
    const ans = answers[q.id];
    if (q.type === 'essay') {
      records[q.id] = { questionId: q.id, value: ans?.value ?? '', graded: false, points: 0 };
      return;
    }
    const correct = checkAnswer(q, ans?.value ?? '');
    const points = correct ? q.points : 0;
    score += points;
    records[q.id] = { questionId: q.id, value: ans?.value ?? '', correct, points, graded: true };
  });
  return { score, maxScore, records };
}

export function startAttempt(examId: string, userId: string): Attempt {
  const db = getDB();
  const exam = db.exams.find((e) => e.id === examId)!;
  const order = exam.shuffle ? [...exam.questionIds].sort(() => Math.random() - 0.5) : exam.questionIds;
  const attempt: Attempt = {
    id: uid('att'), examId, studentId: userId, startedAt: now(), submittedAt: null, order,
    answers: {}, score: 0, maxScore: exam.questionIds.reduce((a, id) => a + (db.questions.find((q) => q.id === id)?.points ?? 0), 0),
    status: 'in-progress',
  };
  mutate((d) => {
    d.attempts.unshift(attempt);
  });
  return attempt;
}

export function saveAnswer(attemptId: string, questionId: string, value: string) {
  mutate((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a) return;
    a.answers[questionId] = { questionId, value };
  });
}

export function submitAttempt(attemptId: string): Attempt | null {
  const db = getDB();
  const attempt = db.attempts.find((a) => a.id === attemptId);
  if (!attempt) return null;
  const exam = db.exams.find((e) => e.id === attempt.examId)!;
  const questions = attempt.order.map((id) => db.questions.find((q) => q.id === id)).filter(Boolean) as Question[];
  const { score, maxScore, records } = gradeAttempt(exam, questions, attempt.answers);
  const percent = maxScore ? (score / maxScore) * 100 : 0;
  mutate((d) => {
    const a = d.attempts.find((x) => x.id === attemptId)!;
    a.answers = records;
    a.score = score;
    a.maxScore = maxScore;
    a.submittedAt = now();
    a.status = 'submitted';
    const u = d.users.find((x) => x.id === a.studentId);
    if (u) u.xp += score * 10 + (percent >= exam.passScore ? 40 : 0);
    grantBadge(d, a.studentId, 'ach-first-exam');
    if (maxScore > 0 && score === maxScore) grantBadge(d, a.studentId, 'ach-perfect');
    if (u) log(d, u.id, u.name, 'سلّم امتحاناً', `${exam.title} — ${score}/${maxScore}`, 'exam');
  });
  return getDB().attempts.find((a) => a.id === attemptId) ?? null;
}

export function gradeEssayAnswer(attemptId: string, questionId: string, points: number) {
  mutate((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a) return;
    const q = d.questions.find((x) => x.id === questionId);
    const rec = a.answers[questionId];
    if (!rec || !q) return;
    const clamped = Math.max(0, Math.min(q.points, points));
    const delta = clamped - (rec.points ?? 0);
    rec.points = clamped;
    rec.graded = true;
    rec.correct = clamped >= q.points * 0.5;
    a.score += delta;
  });
}

export function markNotificationsRead(userId: string) {
  mutate((d) => {
    d.notifications.forEach((n) => {
      if (!n.readBy.includes(userId)) n.readBy.push(userId);
    });
  });
}

export function createTicket(userId: string, subject: string, category: string, body: string) {
  mutate((d) => {
    d.tickets.unshift({
      id: uid('tkt'), studentId: userId, subject, category, status: 'open', createdAt: now(),
      messages: [{ id: uid('m'), from: 'user', body, at: now() }],
    });
    const u = d.users.find((x) => x.id === userId);
    log(d, userId, u?.name ?? 'طالب', 'أنشأ تذكرة دعم', subject, 'support');
  });
}

export function replyTicket(ticketId: string, body: string, from: 'user' | 'support') {
  mutate((d) => {
    const t = d.tickets.find((x) => x.id === ticketId);
    if (!t) return;
    t.messages.push({ id: uid('m'), from, body, at: now() });
    t.status = from === 'support' ? 'answered' : 'open';
    if (from === 'support') {
      d.notifications.unshift({
        id: uid('n'), title: 'رد على تذكرة الدعم', body: `تم الرد على تذكرتك: ${t.subject}`, type: 'support',
        audience: 'student', studentId: t.studentId, createdAt: now(), readBy: [],
      });
    }
  });
}

export function closeTicket(ticketId: string) {
  mutate((d) => {
    const t = d.tickets.find((x) => x.id === ticketId);
    if (t) t.status = 'closed';
  });
}

export function registerStudent(input: {
  name: string; phone: string; parentPhone: string; governorate: string; gradeId: GradeId; password: string;
}): { ok: boolean; message: string; userId?: string } {
  const db = getDB();
  if (db.users.some((u) => u.phone === input.phone)) return { ok: false, message: 'هذا الرقم مسجل بالفعل. جرّب تسجيل الدخول.' };
  const id = uid('u');
  mutate((d) => {
    d.users.push({
      id, role: 'student', name: input.name, phone: input.phone, parentPhone: input.parentPhone,
      governorate: input.governorate, gradeId: input.gradeId, password: input.password, xp: 0,
      joinedAt: now(), active: true, demo: true,
    });
    d.notifications.unshift({
      id: uid('n'), title: 'أهلاً بك في أطلس', body: 'تم إنشاء حسابك. ابدأ بمحاضرة مجانية أو اشترك في كورس.',
      type: 'system', audience: 'student', studentId: id, createdAt: now(), readBy: [],
    });
    log(d, id, input.name, 'أنشأ حساباً', `${input.gradeId} — ${input.governorate}`, 'auth');
  });
  return { ok: true, message: 'تم إنشاء الحساب.', userId: id };
}

export function updateProfile(userId: string, patch: Partial<Pick<User, 'name' | 'phone' | 'parentPhone' | 'governorate' | 'password'>>) {
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (u) Object.assign(u, patch);
  });
}

export function revokeSession(sessionId: string) {
  mutate((d) => {
    d.sessions = d.sessions.filter((s) => s.id !== sessionId);
  });
}

/* ---------------- teacher / admin ---------------- */

export function upsertCourse(course: DB['courses'][number]) {
  mutate((d) => {
    const i = d.courses.findIndex((c) => c.id === course.id);
    if (i >= 0) d.courses[i] = course;
    else d.courses.unshift(course);
  });
}
export function deleteCourse(courseId: string) {
  mutate((d) => {
    d.courses = d.courses.filter((c) => c.id !== courseId);
    d.lectures = d.lectures.filter((l) => l.courseId !== courseId);
  });
}
export function upsertLecture(lecture: DB['lectures'][number]) {
  mutate((d) => {
    const i = d.lectures.findIndex((l) => l.id === lecture.id);
    if (i >= 0) d.lectures[i] = lecture;
    else d.lectures.push(lecture);
    const c = d.courses.find((x) => x.id === lecture.courseId);
    if (c && !c.lectureIds.includes(lecture.id)) c.lectureIds.push(lecture.id);
  });
}
export function deleteLecture(lectureId: string) {
  mutate((d) => {
    d.lectures = d.lectures.filter((l) => l.id !== lectureId);
    d.courses.forEach((c) => (c.lectureIds = c.lectureIds.filter((id) => id !== lectureId)));
  });
}
export function upsertExam(exam: Exam) {
  mutate((d) => {
    const i = d.exams.findIndex((e) => e.id === exam.id);
    if (i >= 0) d.exams[i] = exam;
    else d.exams.unshift(exam);
  });
}
export function deleteExam(examId: string) {
  mutate((d) => {
    d.exams = d.exams.filter((e) => e.id !== examId);
    d.lectures.forEach((l) => {
      if (l.examId === examId) l.examId = null;
    });
  });
}
export function upsertQuestion(q: Question) {
  mutate((d) => {
    const i = d.questions.findIndex((x) => x.id === q.id);
    if (i >= 0) d.questions[i] = q;
    else d.questions.unshift(q);
  });
}
export function deleteQuestion(id: string) {
  mutate((d) => {
    d.questions = d.questions.filter((q) => q.id !== id);
    d.exams.forEach((e) => (e.questionIds = e.questionIds.filter((q) => q !== id)));
  });
}
export function toggleStudentActive(userId: string) {
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (u) u.active = !u.active;
  });
}
export function toggleSubscription(subId: string) {
  mutate((d) => {
    const s = d.subscriptions.find((x) => x.id === subId);
    if (s) s.active = !s.active;
  });
}
export function grantSubscription(studentId: string, label: string, days: number, kind: SubKind = 'term') {
  mutate((d) => {
    d.subscriptions.unshift({
      id: uid('sub'), studentId, kind, targetId: null, label, startAt: now(),
      endAt: new Date(Date.now() + days * 86400000).toISOString(), active: true, price: 0, source: 'grant',
    });
  });
}
export function createCodes(batch: string, kind: 'course' | 'term' | 'year' | 'wallet', value: number, count: number, targetId: string | null = null) {
  const made: string[] = [];
  mutate((d) => {
    for (let i = 0; i < count; i++) {
      const code = `ATLAS-${kind.toUpperCase().slice(0, 4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${String(d.codes.length + i).slice(-2)}`;
      made.push(code);
      d.codes.unshift({ id: uid('code'), code, kind, targetId, value, usedBy: null, usedAt: null, createdAt: now(), batch });
    }
  });
  return made;
}
export function createCoupon(code: string, percent: number, usageLimit: number, expiresAt: string | null) {
  mutate((d) => {
    d.coupons.unshift({ id: uid('cp'), code: code.toUpperCase(), percent, active: true, usageLimit, used: 0, expiresAt });
  });
}
export function toggleCoupon(id: string) {
  mutate((d) => {
    const c = d.coupons.find((x) => x.id === id);
    if (c) c.active = !c.active;
  });
}
export function sendAnnouncement(title: string, body: string, audience: 'all' | 'grade', gradeId?: GradeId) {
  mutate((d) => {
    d.notifications.unshift({ id: uid('n'), title, body, type: 'announcement', audience, gradeId, createdAt: now(), readBy: [] });
    const t = d.users.find((u) => u.role === 'teacher');
    log(d, t?.id ?? 'u-teacher', t?.name ?? 'أ/ عماد عادل', 'أرسل إعلاناً', title, 'system');
  });
}
export function upsertAssistant(user: User) {
  mutate((d) => {
    const i = d.users.findIndex((u) => u.id === user.id);
    if (i >= 0) d.users[i] = user;
    else d.users.push(user);
  });
}
export function saveSettings(patch: Partial<Settings>) {
  mutate((d) => {
    d.settings = { ...d.settings, ...patch };
  });
}
export function saveAttendance(groupId: string, date: string, entries: { studentId: string; status: 'present' | 'absent' | 'late' }[]) {
  mutate((d) => {
    const id = `att-${groupId}-${date}`;
    const rec = { id, groupId, date, token: `QR-${groupId}-${date.replace(/-/g, '')}`, entries };
    const i = d.attendance.findIndex((a) => a.id === id);
    if (i >= 0) d.attendance[i] = rec;
    else d.attendance.unshift(rec);
  });
}
export function upsertCenterStudent(s: DB['centerStudents'][number]) {
  mutate((d) => {
    const i = d.centerStudents.findIndex((x) => x.id === s.id);
    if (i >= 0) d.centerStudents[i] = s;
    else d.centerStudents.push(s);
    const g = d.groups.find((x) => x.id === s.groupId);
    if (g && !g.studentIds.includes(s.id)) g.studentIds.push(s.id);
  });
}
export function deleteCenterStudent(id: string) {
  mutate((d) => {
    d.centerStudents = d.centerStudents.filter((s) => s.id !== id);
    d.groups.forEach((g) => (g.studentIds = g.studentIds.filter((x) => x !== id)));
  });
}
export function linkCenterToPlatform(centerStudentId: string, userId: string | null) {
  mutate((d) => {
    const s = d.centerStudents.find((x) => x.id === centerStudentId);
    if (s) s.platformUserId = userId;
  });
}

// ---------- curriculum tree (grades / subjects / units / lessons) ----------

export function upsertGrade(grade: DB['grades'][number]) {
  mutate((d) => {
    const i = d.grades.findIndex((g) => g.id === grade.id);
    if (i >= 0) d.grades[i] = grade;
    else d.grades.push(grade);
    log(d, 'u-teacher', 'أ/ عماد عادل', i >= 0 ? 'عدّل صفاً' : 'أضاف صفاً', grade.name, 'content');
  });
}

export function deleteGrade(gradeId: string): { ok: boolean; message: string } {
  const db = getDB();
  if (db.users.some((u) => u.gradeId === gradeId) || db.courses.some((c) => c.gradeId === gradeId)) {
    return { ok: false, message: 'لا يمكن حذف صف عليه طلاب أو كورسات. انقلهم أولاً.' };
  }
  mutate((d) => {
    d.grades = d.grades.filter((g) => g.id !== gradeId);
    log(d, 'u-teacher', 'أ/ عماد عادل', 'حذف صفاً', gradeId, 'content');
  });
  return { ok: true, message: 'تم حذف الصف.' };
}

function gradeTerm(d: DB, gradeId: GradeId, termId: TermId) {
  const grade = d.grades.find((g) => g.id === gradeId);
  return grade?.terms.find((t) => t.id === termId);
}

export function upsertSubject(gradeId: GradeId, termId: TermId, subject: DB['grades'][number]['terms'][number]['subjects'][number]) {
  mutate((d) => {
    const term = gradeTerm(d, gradeId, termId);
    if (!term) return;
    const i = term.subjects.findIndex((s) => s.id === subject.id);
    if (i >= 0) term.subjects[i] = subject;
    else term.subjects.push(subject);
    log(d, 'u-teacher', 'أ/ عماد عادل', i >= 0 ? 'عدّل مادة' : 'أضاف مادة', subject.name, 'content');
  });
}

export function deleteSubject(gradeId: GradeId, termId: TermId, subjectId: string) {
  mutate((d) => {
    const term = gradeTerm(d, gradeId, termId);
    if (!term) return;
    term.subjects = term.subjects.filter((s) => s.id !== subjectId);
    log(d, 'u-teacher', 'أ/ عماد عادل', 'حذف مادة', subjectId, 'content');
  });
}

export function upsertUnit(gradeId: GradeId, termId: TermId, subjectId: string, unit: DB['grades'][number]['terms'][number]['subjects'][number]['units'][number]) {
  mutate((d) => {
    const subject = gradeTerm(d, gradeId, termId)?.subjects.find((s) => s.id === subjectId);
    if (!subject) return;
    const i = subject.units.findIndex((u) => u.id === unit.id);
    if (i >= 0) subject.units[i] = unit;
    else subject.units.push(unit);
    log(d, 'u-teacher', 'أ/ عماد عادل', i >= 0 ? 'عدّل وحدة' : 'أضاف وحدة', unit.title, 'content');
  });
}

export function deleteUnit(gradeId: GradeId, termId: TermId, subjectId: string, unitId: string) {
  mutate((d) => {
    const subject = gradeTerm(d, gradeId, termId)?.subjects.find((s) => s.id === subjectId);
    if (!subject) return;
    subject.units = subject.units.filter((u) => u.id !== unitId);
    log(d, 'u-teacher', 'أ/ عماد عادل', 'حذف وحدة', unitId, 'content');
  });
}

export function upsertLesson(gradeId: GradeId, termId: TermId, subjectId: string, unitId: string, lesson: { id: string; title: string; summary?: string }) {
  mutate((d) => {
    const unit = gradeTerm(d, gradeId, termId)?.subjects.find((s) => s.id === subjectId)?.units.find((u) => u.id === unitId);
    if (!unit) return;
    const i = unit.lessons.findIndex((l) => l.id === lesson.id);
    if (i >= 0) unit.lessons[i] = lesson;
    else unit.lessons.push(lesson);
    log(d, 'u-teacher', 'أ/ عماد عادل', i >= 0 ? 'عدّل درساً' : 'أضاف درساً', lesson.title, 'content');
  });
}

export function deleteLesson(gradeId: GradeId, termId: TermId, subjectId: string, unitId: string, lessonId: string) {
  mutate((d) => {
    const unit = gradeTerm(d, gradeId, termId)?.subjects.find((s) => s.id === subjectId)?.units.find((u) => u.id === unitId);
    if (!unit) return;
    unit.lessons = unit.lessons.filter((l) => l.id !== lessonId);
    log(d, 'u-teacher', 'أ/ عماد عادل', 'حذف درساً', lessonId, 'content');
  });
}

// ---------- center groups ----------

export function upsertGroup(group: DB['groups'][number]) {
  mutate((d) => {
    const i = d.groups.findIndex((g) => g.id === group.id);
    if (i >= 0) d.groups[i] = group;
    else d.groups.push(group);
  });
}

export function saveGroupSlots(groupId: string, slots: { day: string; time: string }[]) {
  mutate((d) => {
    const g = d.groups.find((x) => x.id === groupId);
    if (!g) return;
    g.slots = slots;
    log(d, 'u-teacher', 'أ/ عماد عادل', 'عدّل مواعيد مجموعة', `${g.name}: ${slots.map((s) => `${s.day} ${s.time}`).join(' · ') || 'بدون مواعيد'}`, 'content');
  });
}
