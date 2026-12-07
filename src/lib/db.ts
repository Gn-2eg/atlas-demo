import { storage } from './storage';
import type { DB, Attempt, LectureProgress } from '@/data/types';
import { GRADES } from '@/data/curriculum';
import { COURSES, LECTURES } from '@/data/courses';
import { EXAMS } from '@/data/exams';
import { ALL_QUESTIONS } from '@/data/questions';
import { ACHIEVEMENTS, CHALLENGES, FAQ, FIGURES, FLASHCARDS, TESTIMONIALS, TIMELINE, TOP_STUDENTS } from '@/data/extras';
import { ACTIVITY, ATTENDANCE, CENTER_STUDENTS, CODES, COUPONS, GROUPS, NOTIFICATIONS, TICKETS, TRANSACTIONS, USERS, WALLET_ENTRIES, SUBSCRIPTIONS } from '@/data/people';

export const DB_KEY = 'atlas.db.v4';
export const DB_VERSION = 4;

const PROGRESS: LectureProgress[] = [
  { studentId: 'u-student', lectureId: 'c-sec3-hist-t1-l1', positionSec: 1680, completed: true, completedAt: '2026-11-10T19:20:00.000Z', updatedAt: '2026-11-10T19:20:00.000Z' },
  { studentId: 'u-student', lectureId: 'c-sec3-hist-t1-l2', positionSec: 1800, completed: true, completedAt: '2026-11-18T21:05:00.000Z', updatedAt: '2026-11-18T21:05:00.000Z' },
  { studentId: 'u-student', lectureId: 'c-sec3-geo-t1-l1', positionSec: 1500, completed: true, completedAt: '2026-11-25T20:40:00.000Z', updatedAt: '2026-11-25T20:40:00.000Z' },
  { studentId: 'u-student', lectureId: 'c-sec3-geo-t1-l2', positionSec: 480, completed: false, completedAt: null, updatedAt: '2026-12-07T08:40:00.000Z' },
  { studentId: 'u-student2', lectureId: 'c-sec3-hist-t1-l1', positionSec: 1680, completed: true, completedAt: '2026-11-05T18:00:00.000Z', updatedAt: '2026-11-05T18:00:00.000Z' },
];

const ATTEMPTS: Attempt[] = [
  {
    id: 'att-1001', examId: 'ex-c-sec3-hist-t1-l2', studentId: 'u-student', startedAt: '2026-11-18T20:40:00.000Z',
    submittedAt: '2026-11-18T20:52:00.000Z', order: [], answers: {}, score: 5, maxScore: 5, status: 'submitted',
  },
  {
    id: 'att-1002', examId: 'ex-c-sec3-geo-t1-l1', studentId: 'u-student', startedAt: '2026-11-25T20:10:00.000Z',
    submittedAt: '2026-11-25T20:22:00.000Z', order: [], answers: {}, score: 4, maxScore: 6, status: 'submitted',
  },
];

type Homework = { id: string; lectureId: string; studentId: string; submittedAt: string | null; grade: number | null; text: string };

const HOMEWORKS: Homework[] = [
  { id: 'hw-1', lectureId: 'c-sec3-hist-t1-l1', studentId: 'u-student', submittedAt: '2026-11-11T20:00:00.000Z', grade: 9, text: 'قارنت بين مطالب 1919 وما تحقق في 1922: تحقق الاستقلال الاسمي بتحفظات، ولم تتحقق مطالب الجلاء الكامل ولا الاستقلال التام.' },
  { id: 'hw-2', lectureId: 'c-sec3-hist-t1-l2', studentId: 'u-student', submittedAt: null, grade: null, text: '' },
];

// Single-lecture price derived from the course price and its lecture count.
function pricedLectures() {
  return structuredClone(LECTURES).map((l) => {
    const course = COURSES.find((c) => c.id === l.courseId);
    const count = LECTURES.filter((x) => x.courseId === l.courseId).length || 1;
    const price = Math.max(20, Math.round(((course?.price ?? 0) / count) / 5) * 5);
    return { ...l, price };
  });
}

export function buildSeed(): DB {
  return {
    version: DB_VERSION,
    seededAt: new Date().toISOString(),
    settings: {
      platformName: 'أطلس', platformLatin: 'ATLAS', tagline: 'اكتشف العالم، افهم التاريخ، واصنع مستقبلك',
      logoMark: 'atlas', primaryColor: '#14263C', accentColor: '#A8792E',
      contactPhone: '01000000002', contactEmail: 'info@atlas-demo.example',
      supportWhatsapp: null, announcement: 'نسخة تجريبية للعرض — البيانات والأسعار والإحصائيات تجريبية.', assistantCanEditContent: true,
    },
    users: structuredClone(USERS),
    grades: GRADES,
    courses: structuredClone(COURSES),
    lectures: pricedLectures(),
    questions: structuredClone(ALL_QUESTIONS),
    exams: structuredClone(EXAMS),
    attempts: structuredClone(ATTEMPTS),
    progress: structuredClone(PROGRESS),
    subscriptions: structuredClone(SUBSCRIPTIONS),
    transactions: structuredClone(TRANSACTIONS),
    walletEntries: structuredClone(WALLET_ENTRIES),
    codes: structuredClone(CODES),
    coupons: structuredClone(COUPONS),
    notifications: structuredClone(NOTIFICATIONS),
    activity: structuredClone(ACTIVITY),
    tickets: structuredClone(TICKETS),
    groups: structuredClone(GROUPS),
    centerStudents: structuredClone(CENTER_STUDENTS),
    attendance: structuredClone(ATTENDANCE),
    badges: [
      { userId: 'u-student', achievementId: 'ach-first-lecture', at: '2026-11-10T19:21:00.000Z' },
      { userId: 'u-student', achievementId: 'ach-first-exam', at: '2026-11-18T20:53:00.000Z' },
      { userId: 'u-student', achievementId: 'ach-perfect', at: '2026-11-18T20:53:00.000Z' },
    ],
    challenges: structuredClone(CHALLENGES),
    challengesDone: [{ userId: 'u-student', challengeId: 'ch-1', at: '2026-12-06T20:00:00.000Z' }],
    sessions: [
      { id: 'ses-1', userId: 'u-student', device: 'Chrome على Android', where: 'القاهرة، مصر', at: '2026-12-07T08:30:00.000Z', current: true },
      { id: 'ses-2', userId: 'u-student', device: 'Safari على iPhone', where: 'القاهرة، مصر', at: '2026-12-05T21:10:00.000Z', current: false },
    ],
    topStudents: structuredClone(TOP_STUDENTS),
    testimonials: structuredClone(TESTIMONIALS),
    faq: structuredClone(FAQ),
    timeline: structuredClone(TIMELINE),
    figures: structuredClone(FIGURES),
    flashcards: structuredClone(FLASHCARDS),
    homeworks: structuredClone(HOMEWORKS),
  };
}

let state: DB = load();
const listeners = new Set<() => void>();

function load(): DB {
  try {
    const raw = storage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && parsed.version === DB_VERSION) return parsed;
    }
  } catch {
    /* storage unavailable: fall back to in-memory seed */
  }
  const seed = buildSeed();
  try {
    storage.setItem(DB_KEY, JSON.stringify(seed));
  } catch {
    /* ignore */
  }
  return seed;
}

export function getDB(): DB {
  return state;
}
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() {
  listeners.forEach((fn) => fn());
}

export function mutate(fn: (db: DB) => void) {
  const next = structuredClone(state);
  fn(next);
  state = next;
  try {
    storage.setItem(DB_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  emit();
}

export function resetDemo() {
  state = buildSeed();
  try {
    storage.setItem(DB_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  emit();
}

export const ACHIEVEMENTS_ALL = ACHIEVEMENTS;
