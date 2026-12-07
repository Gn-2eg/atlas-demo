import type { DB, Course, Exam, GradeId, Lecture, Question, Subscription, User } from '@/data/types';

export const subsOf = (db: DB, userId: string | undefined): Subscription[] =>
  userId ? db.subscriptions.filter((s) => s.studentId === userId && s.active) : [];

const live = (s: Subscription) => new Date(s.endAt).getTime() > Date.now();

export function hasCourseAccess(db: DB, userId: string | undefined, courseId: string): boolean {
  if (!userId) return false;
  const subs = subsOf(db, userId).filter(live);
  if (subs.some((s) => s.kind === 'course' && s.targetId === courseId)) return true;
  // only whole-term / whole-year / monthly plans unlock every course;
  // a single-lecture purchase must not open the rest of the catalogue
  return subs.some((s) => s.kind === 'term' || s.kind === 'year' || s.kind === 'monthly');
}

export function lectureSub(db: DB, userId: string | undefined, lectureId: string): boolean {
  return subsOf(db, userId).filter(live).some((s) => s.kind === 'lecture' && s.targetId === lectureId);
}

export function lecturePrice(db: DB, lecture: Lecture): number {
  if (typeof lecture.price === 'number' && lecture.price > 0) return lecture.price;
  const course = courseOf(db, lecture.courseId);
  const count = lecturesOf(db, lecture.courseId).length || 1;
  const raw = (course?.price ?? 0) / count;
  return Math.max(20, Math.round(raw / 5) * 5);
}

export function hasLectureAccess(db: DB, userId: string | undefined, lecture: Lecture): boolean {
  if (lecture.free) return true;
  if (hasCourseAccess(db, userId, lecture.courseId)) return true;
  return lectureSub(db, userId, lecture.id);
}

export function lecturesOf(db: DB, courseId: string): Lecture[] {
  return db.lectures.filter((l) => l.courseId === courseId).sort((a, b) => a.order - b.order);
}
export const courseOf = (db: DB, id: string | undefined): Course | undefined => db.courses.find((c) => c.id === id);

export function courseProgress(db: DB, userId: string | undefined, courseId: string) {
  const lectures = lecturesOf(db, courseId);
  const done = lectures.filter((l) => db.progress.some((p) => p.studentId === userId && p.lectureId === l.id && p.completed));
  return { total: lectures.length, done: done.length, percent: lectures.length ? Math.round((done.length / lectures.length) * 100) : 0 };
}

export function nextLecture(db: DB, userId: string | undefined): { lecture: Lecture; course: Course } | null {
  const subs = subsOf(db, userId).filter(live);
  const courseIds = new Set<string>();
  subs.forEach((s) => {
    if (s.kind === 'course' && s.targetId) courseIds.add(s.targetId);
    if (s.kind !== 'course') db.courses.forEach((c) => courseIds.add(c.id));
  });
  for (const courseId of courseIds) {
    for (const l of lecturesOf(db, courseId)) {
      const p = db.progress.find((x) => x.studentId === userId && x.lectureId === l.id);
      if (p && !p.completed && p.positionSec > 5) return { lecture: l, course: courseOf(db, courseId)! };
      if (!p) {
        const course = courseOf(db, courseId);
        if (course) return { lecture: l, course };
      }
    }
  }
  return null;
}

export function examQuestions(db: DB, exam: Exam, order?: string[]): Question[] {
  const ids = order && order.length ? order : exam.questionIds;
  return ids.map((id) => db.questions.find((q) => q.id === id)).filter(Boolean) as Question[];
}

export function attemptOf(db: DB, examId: string, userId: string | undefined) {
  return db.attempts.filter((a) => a.examId === examId && a.studentId === userId).sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt));
}

export function examStatus(db: DB, exam: Exam, userId: string | undefined) {
  const attempts = attemptOf(db, exam.id, userId);
  const best = attempts.reduce((m, a) => Math.max(m, a.maxScore ? (a.score / a.maxScore) * 100 : 0), 0);
  const passed = best >= exam.passScore;
  return { attempts: attempts.length, best: Math.round(best), passed, canRetry: attempts.length < exam.attemptsAllowed };
}

export const LEVEL_TITLES = ['مستكشف', 'دارس', 'باحث', 'مؤرخ', 'جغرافي', 'خبير', 'أستاذ'];
export function levelInfo(xp: number) {
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 120)) + 1);
  const base = (level - 1) ** 2 * 120;
  const next = level ** 2 * 120;
  const percent = Math.min(100, Math.round(((xp - base) / Math.max(1, next - base)) * 100));
  return { level, title: LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)], base, next, percent };
}

export function studentStats(db: DB, userId: string | undefined) {
  const attempts = db.attempts.filter((a) => a.studentId === userId && a.status === 'submitted');
  const percent = attempts.map((a) => (a.maxScore ? (a.score / a.maxScore) * 100 : 0));
  const avg = percent.length ? percent.reduce((a, b) => a + b, 0) / percent.length : 0;
  const completed = db.progress.filter((p) => p.studentId === userId && p.completed).length;
  const byTag = new Map<string, { right: number; total: number }>();
  attempts.forEach((a) => {
    const exam = db.exams.find((e) => e.id === a.examId);
    exam?.questionIds.forEach((qid) => {
      const q = db.questions.find((x) => x.id === qid);
      const ans = a.answers[qid];
      if (!q || !ans || q.type === 'essay') return;
      const key = q.unit ?? q.tags[0] ?? q.subject;
      const cur = byTag.get(key) ?? { right: 0, total: 0 };
      cur.total += 1;
      if (ans.correct) cur.right += 1;
      byTag.set(key, cur);
    });
  });
  const topics = [...byTag.entries()].map(([topic, v]) => ({ topic, percent: Math.round((v.right / v.total) * 100), total: v.total }));
  const weak = topics.filter((t) => t.percent < 70).sort((a, b) => a.percent - b.percent);
  const strong = topics.filter((t) => t.percent >= 80).sort((a, b) => b.percent - a.percent);
  return { attempts: attempts.length, avg: Math.round(avg), completed, weak, strong, topics };
}

export function streakDays(db: DB, userId: string | undefined) {
  const dates = new Set<string>();
  db.progress.filter((p) => p.studentId === userId).forEach((p) => dates.add(p.updatedAt.slice(0, 10)));
  db.attempts.filter((a) => a.studentId === userId).forEach((a) => dates.add(a.startedAt.slice(0, 10)));
  let streak = 0;
  const day = new Date();
  for (let i = 0; i < 60; i++) {
    const key = day.toISOString().slice(0, 10);
    if (dates.has(key)) streak += 1;
    else if (i > 0) break;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

export const gradeName = (db: DB, id: GradeId | undefined) => db.grades.find((g) => g.id === id)?.name ?? '—';
export const studentOf = (db: DB, id: string | undefined): User | undefined => db.users.find((u) => u.id === id);
export const walletBalance = (db: DB, userId: string | undefined) =>
  db.walletEntries.filter((w) => w.studentId === userId).reduce((a, b) => a + b.amount, 0);
export const unreadCount = (db: DB, userId: string | undefined) =>
  db.notifications.filter((n) => visibleNotifications(db, userId).includes(n) && !n.readBy.includes(userId ?? '')).length;

export function visibleNotifications(db: DB, userId: string | undefined) {
  const user = studentOf(db, userId);
  return db.notifications.filter((n) => {
    if (n.audience === 'all') return true;
    if (n.audience === 'grade') return n.gradeId === user?.gradeId;
    return n.studentId === userId;
  });
}
export function myExams(db: DB, userId: string | undefined) {
  const user = studentOf(db, userId);
  if (!user?.gradeId) return [];
  return db.exams.filter((e) => e.published && e.gradeId === user.gradeId);
}
export const teacherStats = (db: DB) => {
  const students = db.users.filter((u) => u.role === 'student');
  const revenue = db.transactions.filter((t) => t.status === 'paid').reduce((a, b) => a + b.total, 0);
  const attempts = db.attempts.filter((a) => a.status === 'submitted');
  const avg = attempts.length ? Math.round(attempts.reduce((a, b) => a + (b.maxScore ? (b.score / b.maxScore) * 100 : 0), 0) / attempts.length) : 0;
  const watched = db.progress.filter((p) => p.completed).length;
  return { students: students.length, revenue, attempts: attempts.length, avg, watched, subs: db.subscriptions.filter((s) => s.active).length };
};
