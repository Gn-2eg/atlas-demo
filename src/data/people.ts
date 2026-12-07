import type {
  ActivationCode, ActivityLog, AttendanceRecord, CenterGroup, CenterStudent, Coupon, DB, Notification,
  Subscription, SupportTicket, Transaction, User, WalletEntry,
} from './types';

export const DEMO_PASSWORD = 'demo1234';

export const USERS: User[] = [
  {
    id: 'u-student', role: 'student', name: 'أحمد محمد إبراهيم علي', phone: '01000000001', parentPhone: '01000000009',
    governorate: 'القاهرة', gradeId: 'sec3', password: DEMO_PASSWORD, xp: 1480, joinedAt: '2026-09-12T10:20:00.000Z',
    active: true, demo: true, note: 'حساب طالب تجريبي',
  },
  {
    id: 'u-student2', role: 'student', name: 'مريم أحمد سمير حسن', phone: '01000000011', parentPhone: '01000000019',
    governorate: 'الجيزة', gradeId: 'sec3', password: DEMO_PASSWORD, xp: 2210, joinedAt: '2026-09-03T08:10:00.000Z',
    active: true, demo: true,
  },
  {
    id: 'u-student3', role: 'student', name: 'يوسف خالد عبد الله فتحي', phone: '01000000012', parentPhone: '01000000020',
    governorate: 'الإسكندرية', gradeId: 'sec2', password: DEMO_PASSWORD, xp: 940, joinedAt: '2026-09-20T17:40:00.000Z',
    active: true, demo: true,
  },
  {
    id: 'u-teacher', role: 'teacher', name: 'عماد عادل', phone: '01000000002', password: DEMO_PASSWORD, xp: 0,
    joinedAt: '2026-08-01T09:00:00.000Z', active: true, demo: true, note: 'حساب المدرس التجريبي',
  },
  {
    id: 'u-parent', role: 'parent', name: 'محمد إبراهيم السيد', phone: '01000000009', password: DEMO_PASSWORD, xp: 0,
    joinedAt: '2026-09-12T10:25:00.000Z', active: true, demo: true, childrenIds: ['u-student'], note: 'حساب ولي أمر تجريبي',
  },
  {
    id: 'u-assistant', role: 'assistant', name: 'هدى سامي عبد الحميد', phone: '01000000003', password: DEMO_PASSWORD, xp: 0,
    joinedAt: '2026-09-01T09:00:00.000Z', active: true, demo: true,
    permissions: ['courses', 'exams', 'students', 'support'], note: 'حساب مساعد تجريبي',
  },
];

export const SUBSCRIPTIONS: Subscription[] = [
  { id: 'sub-1', studentId: 'u-student', kind: 'course', targetId: 'c-sec3-hist-t1', label: 'تاريخ مصر المعاصر — منهج الثالث الثانوي', startAt: '2026-09-14T10:00:00.000Z', endAt: '2027-06-30T21:00:00.000Z', active: true, price: 350, source: 'purchase' },
  { id: 'sub-2', studentId: 'u-student', kind: 'course', targetId: 'c-sec3-geo-t1', label: 'جغرافيا التنمية — منهج الثالث الثانوي', startAt: '2026-10-02T18:30:00.000Z', endAt: '2027-06-30T21:00:00.000Z', active: true, price: 330, source: 'purchase' },
  { id: 'sub-3', studentId: 'u-student', kind: 'term', targetId: null, label: 'اشتراك الترم الثاني — الثالث الثانوي', startAt: '2026-11-20T09:00:00.000Z', endAt: '2027-02-28T21:00:00.000Z', active: true, price: 600, source: 'code' },
  { id: 'sub-4', studentId: 'u-student2', kind: 'year', targetId: null, label: 'اشتراك السنة — الثالث الثانوي', startAt: '2026-09-03T08:20:00.000Z', endAt: '2027-07-31T21:00:00.000Z', active: true, price: 1500, source: 'purchase' },
  { id: 'sub-5', studentId: 'u-student3', kind: 'monthly', targetId: null, label: 'اشتراك شهري — الثاني الثانوي', startAt: '2026-11-20T17:50:00.000Z', endAt: '2026-12-20T21:00:00.000Z', active: true, price: 200, source: 'center' },
];

export const TRANSACTIONS: Transaction[] = [
  {
    id: 'trx-1', studentId: 'u-student', items: [{ label: 'تاريخ مصر المعاصر — منهج الثالث الثانوي', amount: 350 }],
    discount: 0, total: 350, method: 'card', createdAt: '2026-09-14T10:02:00.000Z', status: 'paid', receiptNo: 'ATL-2026-000141',
  },
  {
    id: 'trx-2', studentId: 'u-student', items: [{ label: 'جغرافيا التنمية — منهج الثالث الثانوي', amount: 330 }],
    discount: 33, total: 297, method: 'wallet', couponCode: 'ATLAS10', createdAt: '2026-10-02T18:31:00.000Z', status: 'paid', receiptNo: 'ATL-2026-000219',
  },
  {
    id: 'trx-3', studentId: 'u-student2', items: [{ label: 'اشتراك السنة — الثالث الثانوي', amount: 1500 }],
    discount: 0, total: 1500, method: 'fawry', createdAt: '2026-09-03T08:22:00.000Z', status: 'paid', receiptNo: 'ATL-2026-000052',
  },
  {
    id: 'trx-4', studentId: 'u-student3', items: [{ label: 'اشتراك شهري — الثاني الثانوي', amount: 200 }],
    discount: 0, total: 200, method: 'center-code', codeValue: 'CENTER-SEC2-77', createdAt: '2026-11-20T17:52:00.000Z', status: 'paid', receiptNo: 'ATL-2026-000388',
  },
];

export const WALLET_ENTRIES: WalletEntry[] = [
  { id: 'w-1', studentId: 'u-student', amount: 300, label: 'شحن محفظة تجريبي (فودافون كاش)', at: '2026-10-01T12:00:00.000Z' },
  { id: 'w-2', studentId: 'u-student', amount: -297, label: 'شراء كورس جغرافيا التنمية', at: '2026-10-02T18:31:00.000Z' },
  { id: 'w-3', studentId: 'u-student', amount: 117, label: 'رصيد مسترد من كوبون', at: '2026-10-02T18:31:00.000Z' },
];

export const CODES: ActivationCode[] = [
  { id: 'code-1', code: 'ATLAS-TERM2-2026', kind: 'term', targetId: null, value: 600, usedBy: 'u-student', usedAt: '2026-11-20T09:05:00.000Z', createdAt: '2026-11-01T09:00:00.000Z', batch: 'ترم ثاني 2026' },
  { id: 'code-2', code: 'ATLAS-GEO-8814', kind: 'course', targetId: 'c-sec3-geo-t1', value: 330, usedBy: null, usedAt: null, createdAt: '2026-11-01T09:00:00.000Z', batch: 'ترم ثاني 2026' },
  { id: 'code-3', code: 'CENTER-SEC2-77', kind: 'term', targetId: null, value: 200, usedBy: 'u-student3', usedAt: '2026-11-20T17:52:00.000Z', createdAt: '2026-11-10T09:00:00.000Z', batch: 'سنتر — الدفعة الأولى' },
  { id: 'code-4', code: 'ATLAS-WALLET-500', kind: 'wallet', targetId: null, value: 500, usedBy: null, usedAt: null, createdAt: '2026-11-15T09:00:00.000Z', batch: 'حملة المحفظة' },
];

export const COUPONS: Coupon[] = [
  { id: 'cp-1', code: 'ATLAS10', percent: 10, active: true, usageLimit: 200, used: 37, expiresAt: '2026-12-31T21:00:00.000Z' },
  { id: 'cp-2', code: 'FIRST50', percent: 50, active: true, usageLimit: 50, used: 12, expiresAt: '2026-12-20T21:00:00.000Z' },
  { id: 'cp-3', code: 'SUMMER25', percent: 25, active: false, usageLimit: 100, used: 100, expiresAt: '2026-09-30T21:00:00.000Z' },
];

export const NOTIFICATIONS: Notification[] = [
  { id: 'n-1', title: 'امتحان شامل يوم الجمعة', body: 'امتحان شامل على الوحدتين الأولى والثانية، الجمعة 11 ديسمبر الساعة 8 مساءً. التوقيت حقيقي ولا يمكن إيقافه بعد البدء.', type: 'exam', audience: 'grade', gradeId: 'sec3', createdAt: '2026-12-06T16:00:00.000Z', readBy: [] },
  { id: 'n-2', title: 'محاضرة جديدة: المشروعات القومية', body: 'تم إضافة محاضرة جديدة في كورس جغرافيا التنمية. المحاضرة متاحة الآن للمشتركين.', type: 'lecture', audience: 'grade', gradeId: 'sec3', createdAt: '2026-12-04T11:30:00.000Z', readBy: ['u-student'] },
  { id: 'n-3', title: 'تم تفعيل اشتراك الترم الثاني', body: 'تم تفعيل اشتراك الترم الثاني بكود التفعيل. الاشتراك ساري حتى نهاية فبراير.', type: 'billing', audience: 'student', studentId: 'u-student', createdAt: '2026-11-20T09:06:00.000Z', readBy: ['u-student'] },
  { id: 'n-4', title: 'نتيجة امتحان المحاضرة', body: 'درجتك في امتحان «ثورة 23 يوليو وقراراتها» هي 5 من 5. أحسنت!', type: 'exam', audience: 'student', studentId: 'u-student', createdAt: '2026-11-28T20:10:00.000Z', readBy: ['u-student'] },
  { id: 'n-5', title: 'تحديث مواعيد السنتر', body: 'مواعيد مجموعة الثالث الثانوي (أ) تغيّرت إلى السبت والثلاثاء 5 مساءً.', type: 'announcement', audience: 'all', createdAt: '2026-12-01T13:00:00.000Z', readBy: ['u-student'] },
  { id: 'n-6', title: 'رد على تذكرة الدعم', body: 'تم الرد على تذكرتك بخصوص استكمال الفيديو من آخر نقطة. راجع مركز الدعم.', type: 'support', audience: 'student', studentId: 'u-student', createdAt: '2026-12-02T10:20:00.000Z', readBy: [] },
];

export const ACTIVITY: ActivityLog[] = [
  { id: 'a-1', at: '2026-12-07T08:40:00.000Z', actorId: 'u-student', actorName: 'أحمد محمد', action: 'أكمل محاضرة', detail: 'الموارد المائية والزراعة', kind: 'content' },
  { id: 'a-2', at: '2026-12-06T19:10:00.000Z', actorId: 'u-student', actorName: 'أحمد محمد', action: 'سلّم امتحاناً', detail: 'امتحان المحاضرة: ثورة 23 يوليو وقراراتها — 5/5', kind: 'exam' },
  { id: 'a-3', at: '2026-12-06T16:00:00.000Z', actorId: 'u-teacher', actorName: 'أ/ عماد عادل', action: 'أرسل إعلاناً', detail: 'امتحان شامل يوم الجمعة', kind: 'system' },
  { id: 'a-4', at: '2026-12-05T12:15:00.000Z', actorId: 'u-teacher', actorName: 'أ/ عماد عادل', action: 'أضاف محاضرة', detail: 'المشروعات القومية والتنمية', kind: 'content' },
  { id: 'a-5', at: '2026-12-04T10:30:00.000Z', actorId: 'u-assistant', actorName: 'هدى سامي', action: 'حدّثت بنك الأسئلة', detail: 'إضافة 6 أسئلة على الجغرافيا', kind: 'content' },
  { id: 'a-6', at: '2026-12-03T21:05:00.000Z', actorId: 'u-student3', actorName: 'يوسف خالد', action: 'شراء اشتراك', detail: 'اشتراك شهري — 200 جنيه', kind: 'money' },
  { id: 'a-7', at: '2026-12-02T10:18:00.000Z', actorId: 'u-assistant', actorName: 'هدى سامي', action: 'أجابت على تذكرة', detail: 'تذكرة #ATL-1042', kind: 'support' },
  { id: 'a-8', at: '2026-11-28T20:08:00.000Z', actorId: 'u-student', actorName: 'أحمد محمد', action: 'سجّل الدخول', detail: 'من Chrome — القاهرة', kind: 'auth' },
  { id: 'a-9', at: '2026-11-20T09:05:00.000Z', actorId: 'u-student', actorName: 'أحمد محمد', action: 'فعّل كوداً', detail: 'ATLAS-TERM2-2026', kind: 'money' },
  { id: 'a-10', at: '2026-11-15T09:00:00.000Z', actorId: 'u-teacher', actorName: 'أ/ عماد عادل', action: 'أنشأ دفعة أكواد', detail: 'حملة المحفظة — 50 كوداً', kind: 'money' },
];

export const TICKETS: SupportTicket[] = [
  {
    id: 'tkt-1', studentId: 'u-student', subject: 'الفيديو يبدأ من الأول كل مرة', category: 'مشكلة تقنية', status: 'answered',
    createdAt: '2026-12-01T09:20:00.000Z',
    messages: [
      { id: 'm-1', from: 'user', body: 'الفيديو بيرجع من الأول كل ما أخرج وأدخل تاني، مش بيكمل من آخر نقطة.', at: '2026-12-01T09:20:00.000Z' },
      { id: 'm-2', from: 'support', body: 'شكراً لتواصلك. تم إصلاح المشكلة: المنصة تحفظ نقطة التوقف تلقائياً كل عشر ثوانٍ، وتستكمل من آخر نقطة عند العودة. جرّب وأخبرنا.', at: '2026-12-02T10:18:00.000Z' },
    ],
  },
  {
    id: 'tkt-2', studentId: 'u-student', subject: 'استفسار عن كود السنتر', category: 'الاشتراكات والدفع', status: 'open',
    createdAt: '2026-12-06T18:40:00.000Z',
    messages: [{ id: 'm-3', from: 'user', body: 'أنا مشترك في السنتر، هل لي كود تفعيل على المنصة؟', at: '2026-12-06T18:40:00.000Z' }],
  },
];

export const GROUPS: CenterGroup[] = [
  { id: 'grp-1', name: 'الثالث الثانوي (أ)', gradeId: 'sec3', room: 'قاعة 1', slots: [{ day: 'السبت', time: '5:00 م' }, { day: 'الثلاثاء', time: '5:00 م' }], studentIds: ['cs-1', 'cs-2', 'cs-3'] },
  { id: 'grp-2', name: 'الثالث الثانوي (ب)', gradeId: 'sec3', room: 'قاعة 2', slots: [{ day: 'الأحد', time: '6:30 م' }], studentIds: ['cs-4'] },
  { id: 'grp-3', name: 'الثاني الثانوي', gradeId: 'sec2', room: 'قاعة 3', slots: [{ day: 'الاثنين', time: '4:00 م' }], studentIds: ['cs-5'] },
];

export const CENTER_STUDENTS: CenterStudent[] = [
  { id: 'cs-1', name: 'أحمد محمد إبراهيم', phone: '01000000001', parentPhone: '01000000009', gradeId: 'sec3', groupId: 'grp-1', platformUserId: 'u-student', paidUntil: '2026-12-31', joinedAt: '2026-09-12' },
  { id: 'cs-2', name: 'مريم أحمد سمير', phone: '01000000011', parentPhone: '01000000019', gradeId: 'sec3', groupId: 'grp-1', platformUserId: 'u-student2', paidUntil: '2026-12-31', joinedAt: '2026-09-03' },
  { id: 'cs-3', name: 'كريم مصطفى فؤاد', phone: '01000000021', parentPhone: '01000000029', gradeId: 'sec3', groupId: 'grp-1', platformUserId: null, paidUntil: '2026-11-30', joinedAt: '2026-10-08' },
  { id: 'cs-4', name: 'سلمى هشام رشدي', phone: '01000000022', parentPhone: '01000000030', gradeId: 'sec3', groupId: 'grp-2', platformUserId: null, paidUntil: '2026-12-31', joinedAt: '2026-10-15' },
  { id: 'cs-5', name: 'يوسف خالد عبد الله', phone: '01000000012', parentPhone: '01000000020', gradeId: 'sec2', groupId: 'grp-3', platformUserId: 'u-student3', paidUntil: '2026-12-20', joinedAt: '2026-09-20' },
];

export const ATTENDANCE: AttendanceRecord[] = [
  { id: 'att-1', groupId: 'grp-1', date: '2026-12-05', token: 'QR-G1-1205', entries: [{ studentId: 'cs-1', status: 'present' }, { studentId: 'cs-2', status: 'present' }, { studentId: 'cs-3', status: 'absent' }] },
  { id: 'att-2', groupId: 'grp-1', date: '2026-12-01', token: 'QR-G1-1201', entries: [{ studentId: 'cs-1', status: 'late' }, { studentId: 'cs-2', status: 'present' }, { studentId: 'cs-3', status: 'present' }] },
  { id: 'att-3', groupId: 'grp-2', date: '2026-12-06', token: 'QR-G2-1206', entries: [{ studentId: 'cs-4', status: 'present' }] },
];

export const SEED_SUBS: Pick<DB, 'subscriptions' | 'transactions' | 'walletEntries' | 'codes' | 'coupons'> = {
  subscriptions: SUBSCRIPTIONS, transactions: TRANSACTIONS, walletEntries: WALLET_ENTRIES, codes: CODES, coupons: COUPONS,
};
