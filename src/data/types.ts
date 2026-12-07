// ATLAS demo data model. All data is fictional demo content for a client presentation.

export type Role = 'student' | 'teacher' | 'parent' | 'assistant';
export type GradeId = 'prep1' | 'prep2' | 'prep3' | 'sec1' | 'sec2' | 'sec3' | (string & {});
export type TermId = 't1' | 't2';

export interface User {
  id: string;
  role: Role;
  name: string;
  phone: string;
  parentPhone?: string;
  governorate?: string;
  gradeId?: GradeId;
  password: string;
  xp: number;
  joinedAt: string;
  active: boolean;
  /** parent accounts: linked student user ids */
  childrenIds?: string[];
  /** assistant accounts: permission keys */
  permissions?: string[];
  demo: boolean;
  note?: string;
}

export interface Lesson {
  id: string;
  title: string;
  summary?: string;
}
export interface Unit {
  id: string;
  title: string;
  lessons: Lesson[];
}
export interface Subject {
  id: string;
  name: string;
  branch?: string;
  units: Unit[];
}
export interface Term {
  id: TermId;
  name: string;
  subjects: Subject[];
}
export interface Grade {
  id: GradeId;
  name: string;
  stage: 'prep' | 'sec';
  short: string;
  tagline: string;
  terms: Term[];
}

export type CourseKind = 'course' | 'revision' | 'exam';
export interface Course {
  id: string;
  slug: string;
  title: string;
  gradeId: GradeId;
  termId: TermId;
  subject: string;
  kind: CourseKind;
  price: number;
  oldPrice?: number;
  description: string;
  longDescription: string;
  cover: string;
  outcomes: string[];
  lectureIds: string[];
  published: boolean;
  featured?: boolean;
  createdAt: string;
}

export interface Lecture {
  id: string;
  courseId: string;
  title: string;
  order: number;
  durationSec: number;
  video: string;
  summary: string[];
  keyPoints: string[];
  pdf: { title: string; url: string; pages: number } | null;
  homework: { id: string; title: string; instructions: string; dueAt: string } | null;
  examId: string | null;
  free: boolean;
  published: boolean;
  lockUntilExamPassed: boolean;
  /** demo price for buying this single lecture */
  price?: number;
}

export type QuestionType = 'mcq' | 'truefalse' | 'essay' | 'map';
export interface QuestionOption {
  id: string;
  text: string;
}
export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: QuestionOption[];
  /** option id, boolean for truefalse, or governorate/country code for map */
  correct: string;
  explanation: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  gradeId: GradeId;
  subject: string;
  unit?: string;
  mapKind?: 'world' | 'egypt';
  image?: string;
  tags: string[];
}

export interface Exam {
  id: string;
  title: string;
  gradeId: GradeId;
  subject: string;
  courseId: string | null;
  lectureId: string | null;
  kind: 'lecture' | 'unit' | 'comprehensive';
  durationMin: number;
  questionIds: string[];
  shuffle: boolean;
  passScore: number;
  attemptsAllowed: number;
  published: boolean;
  createdAt: string;
}

export interface AnswerRecord {
  questionId: string;
  value: string;
  correct?: boolean;
  points?: number;
  graded?: boolean;
}
export interface Attempt {
  id: string;
  examId: string;
  studentId: string;
  startedAt: string;
  submittedAt: string | null;
  order: string[];
  answers: Record<string, AnswerRecord>;
  score: number;
  maxScore: number;
  status: 'in-progress' | 'submitted';
}

export interface LectureProgress {
  studentId: string;
  lectureId: string;
  positionSec: number;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export type SubKind = 'course' | 'lecture' | 'monthly' | 'term' | 'year';
export interface Subscription {
  id: string;
  studentId: string;
  kind: SubKind;
  targetId: string | null;
  label: string;
  startAt: string;
  endAt: string;
  active: boolean;
  price: number;
  source: 'purchase' | 'code' | 'center' | 'grant';
}

export type PayMethod = 'wallet' | 'fawry' | 'vodafone' | 'instapay' | 'card' | 'center-code';
export interface TransactionItem {
  label: string;
  amount: number;
}
export interface Transaction {
  id: string;
  studentId: string;
  items: TransactionItem[];
  discount: number;
  total: number;
  method: PayMethod;
  couponCode?: string;
  codeValue?: string;
  createdAt: string;
  status: 'paid' | 'refunded';
  receiptNo: string;
}
export interface WalletEntry {
  id: string;
  studentId: string;
  amount: number;
  label: string;
  at: string;
}

export interface ActivationCode {
  id: string;
  code: string;
  kind: 'course' | 'term' | 'year' | 'wallet';
  targetId: string | null;
  value: number;
  usedBy: string | null;
  usedAt: string | null;
  createdAt: string;
  batch: string;
}
export interface Coupon {
  id: string;
  code: string;
  percent: number;
  active: boolean;
  usageLimit: number;
  used: number;
  expiresAt: string | null;
}

export type NotifType = 'announcement' | 'exam' | 'lecture' | 'billing' | 'support' | 'system';
export interface Notification {
  id: string;
  title: string;
  body: string;
  type: NotifType;
  audience: 'all' | 'grade' | 'student';
  gradeId?: GradeId;
  studentId?: string;
  createdAt: string;
  readBy: string[];
}

export interface ActivityLog {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: string;
  detail: string;
  kind: 'auth' | 'content' | 'money' | 'exam' | 'support' | 'system';
}

export interface TicketMessage {
  id: string;
  from: 'user' | 'support';
  body: string;
  at: string;
}
export interface SupportTicket {
  id: string;
  studentId: string;
  subject: string;
  category: string;
  status: 'open' | 'answered' | 'closed';
  createdAt: string;
  messages: TicketMessage[];
}

export interface CenterGroup {
  id: string;
  name: string;
  gradeId: GradeId;
  room: string;
  slots: { day: string; time: string }[];
  studentIds: string[];
}
export interface CenterStudent {
  id: string;
  name: string;
  phone: string;
  parentPhone: string;
  gradeId: GradeId;
  groupId: string;
  platformUserId: string | null;
  paidUntil: string;
  joinedAt: string;
}
export interface AttendanceRecord {
  id: string;
  groupId: string;
  date: string;
  token: string;
  entries: { studentId: string; status: 'present' | 'absent' | 'late' }[];
}

export interface Settings {
  platformName: string;
  platformLatin: string;
  tagline: string;
  logoMark: 'atlas' | 'compass' | 'globe' | 'pyramid';
  primaryColor: string;
  accentColor: string;
  contactPhone: string;
  contactEmail: string;
  supportWhatsapp: string | null;
  announcement: string;
  assistantCanEditContent: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  xp: number;
}
export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: 'lectures' | 'exams' | 'xp' | 'streak';
  reward: number;
  endsAt: string;
}
export interface TimelineEvent {
  id: string;
  year: number;
  label: string;
  era: string;
  title: string;
  detail: string;
  place: string;
  figureIds: string[];
}
export interface HistoricalFigure {
  id: string;
  name: string;
  era: string;
  role: string;
  bio: string;
  initials: string;
}
export interface Flashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  kind: 'date' | 'term' | 'person' | 'place';
}
export interface Testimonial {
  id: string;
  name: string;
  grade: string;
  text: string;
}
export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface DB {
  version: number;
  seededAt: string;
  settings: Settings;
  users: User[];
  grades: Grade[];
  courses: Course[];
  lectures: Lecture[];
  questions: Question[];
  exams: Exam[];
  attempts: Attempt[];
  progress: LectureProgress[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  walletEntries: WalletEntry[];
  codes: ActivationCode[];
  coupons: Coupon[];
  notifications: Notification[];
  activity: ActivityLog[];
  tickets: SupportTicket[];
  groups: CenterGroup[];
  centerStudents: CenterStudent[];
  attendance: AttendanceRecord[];
  badges: { userId: string; achievementId: string; at: string }[];
  challenges: Challenge[];
  challengesDone: { userId: string; challengeId: string; at: string }[];
  sessions: { id: string; userId: string; device: string; where: string; at: string; current: boolean }[];
  topStudents: { name: string; grade: string; score: string; note: string }[];
  testimonials: Testimonial[];
  faq: FaqItem[];
  timeline: TimelineEvent[];
  figures: HistoricalFigure[];
  flashcards: Flashcard[];
  homeworks: { id: string; lectureId: string; studentId: string; submittedAt: string | null; grade: number | null; text: string }[];
}
