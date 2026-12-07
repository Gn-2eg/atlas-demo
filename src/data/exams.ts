import type { Exam } from './types';
import { ALL_QUESTIONS } from './questions';
import { COURSES, LECTURES } from './courses';

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
export function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const poolFor = (gradeId: string, subject: string) =>
  ALL_QUESTIONS.filter((q) => q.gradeId === gradeId && q.subject === subject);

export const EXAMS: Exam[] = [
  ...LECTURES.filter((l) => l.examId).map((l) => {
    const course = COURSES.find((c) => c.id === l.courseId)!;
    const pool = poolFor(course.gradeId, course.subject);
    const picked = seededShuffle(pool, hash(l.id)).slice(0, Math.min(5, pool.length));
    return {
      id: l.examId!,
      title: `امتحان المحاضرة: ${l.title}`,
      gradeId: course.gradeId,
      subject: course.subject,
      courseId: course.id,
      lectureId: l.id,
      kind: 'lecture' as const,
      durationMin: 8,
      questionIds: picked.map((q) => q.id),
      shuffle: true,
      passScore: 60,
      attemptsAllowed: 3,
      published: true,
      createdAt: '2026-09-05T09:00:00.000Z',
    };
  }),
  {
    id: 'ex-comp-sec3',
    title: 'امتحان شامل — تاريخ وجغرافيا الثالث الثانوي',
    gradeId: 'sec3', subject: 'التاريخ', courseId: 'c-exam-sec3', lectureId: null, kind: 'comprehensive',
    durationMin: 25,
    questionIds: [
      ...poolFor('sec3', 'التاريخ').slice(0, 6).map((q) => q.id),
      ...poolFor('sec3', 'الجغرافيا').slice(0, 4).map((q) => q.id),
    ],
    shuffle: true, passScore: 60, attemptsAllowed: 5, published: true, createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    id: 'ex-comp-prep3',
    title: 'امتحان شامل — الثالث الإعدادي',
    gradeId: 'prep3', subject: 'التاريخ', courseId: null, lectureId: null, kind: 'comprehensive',
    durationMin: 20,
    questionIds: [
      ...poolFor('prep3', 'التاريخ').slice(0, 5).map((q) => q.id),
      ...poolFor('prep3', 'الجغرافيا').slice(0, 4).map((q) => q.id),
    ],
    shuffle: true, passScore: 60, attemptsAllowed: 5, published: true, createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    id: 'ex-comp-sec1',
    title: 'امتحان شامل — الأول الثانوي',
    gradeId: 'sec1', subject: 'التاريخ', courseId: null, lectureId: null, kind: 'comprehensive',
    durationMin: 20,
    questionIds: [
      ...poolFor('sec1', 'التاريخ').slice(0, 5).map((q) => q.id),
      ...poolFor('sec1', 'الجغرافيا').slice(0, 4).map((q) => q.id),
    ],
    shuffle: true, passScore: 60, attemptsAllowed: 5, published: true, createdAt: '2026-10-01T09:00:00.000Z',
  },
];

export const examById = (id: string | undefined) => EXAMS.find((e) => e.id === id);
export const questionById = (id: string) => ALL_QUESTIONS.find((q) => q.id === id);
