import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useCurrentUser, signOut, homeFor } from '@/lib/auth';
import { getDB, subscribe } from '@/lib/db';
import { unreadCount } from '@/lib/selectors';
import { Wordmark } from './art';
import Icon, { type IconName } from './Icon';
import { cn, useToast } from './ui';
import { useTheme } from '@/lib/theme';
import { DEMO_PASSWORD } from '@/data/people';

const dbSnap = () => getDB();

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button onClick={toggle} className={cn('grid h-9 w-9 place-items-center rounded-lg border border-line text-ink/70 transition-colors hover:border-gold hover:text-gold', className)}
      aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'} title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-4.5 w-4.5" />
    </button>
  );
}

export function DemoBanner() {
  const db = useSyncExternalStore(subscribe, dbSnap);
  const [hidden, setHidden] = useState(false);
  if (hidden || !db.settings.announcement) return null;
  return (
    <div className="no-print relative z-40 bg-navy-deep text-white">
      <div className="container-page flex items-center justify-between gap-3 py-2 text-[11.5px] sm:text-xs">
        <p className="flex items-center gap-2 text-white/80">
          <Icon name="info" className="h-3.5 w-3.5 shrink-0 text-gold" />
          <span>{db.settings.announcement}</span>
        </p>
        <button onClick={() => setHidden(true)} className="rounded p-1 text-white/50 hover:text-white" aria-label="إخفاء التنبيه"><Icon name="close" className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}

const PUBLIC_NAV = [
  { to: '/', label: 'الرئيسية' },
  { to: '/grades', label: 'الصفوف الدراسية' },
  { to: '/courses', label: 'الكورسات' },
  { to: '/support', label: 'الدعم والأسئلة' },
];

export function SiteLayout() {
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); }, [loc.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className={cn('sticky top-0 z-30 border-b transition-colors', scrolled ? 'border-line bg-paper/92 backdrop-blur' : 'border-transparent bg-paper')}>
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" aria-label="أطلس — الصفحة الرئيسية"><Wordmark /></Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {PUBLIC_NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}>{n.label}</NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link to={homeFor(user.role)} className={cn('btn-primary', 'btn-sm')}>لوحتي</Link>
            ) : (
              <>
                <Link to="/login" className="hidden btn-ghost btn-sm sm:inline-flex">تسجيل الدخول</Link>
                <Link to="/demo" className={cn('btn-gold', 'btn-sm')}>تجربة المنصة</Link>
              </>
            )}
            <button className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setOpen(!open)} aria-label="القائمة" aria-expanded={open}>
              <Icon name={open ? 'close' : 'menu'} className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
        {open && (
          <div className="border-t border-line bg-paper lg:hidden">
            <div className="container-page flex flex-col gap-1 py-3">
              {PUBLIC_NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}>{n.label}</NavLink>
              ))}
              <Link to="/login" className="nav-link">تسجيل الدخول</Link>
            </div>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  const db = useSyncExternalStore(subscribe, dbSnap);
  return (
    <footer className="no-print mt-16 border-t border-line bg-surface">
      <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-[13px] leading-7 text-ink/60">
            منصة تعليمية للدراسات الاجتماعية والتاريخ والجغرافيا، تجمع المحاضرات والامتحانات والأطلس التفاعلي في مكان واحد.
          </p>
        </div>
        <div>
          <p className="mb-3 text-[13px] font-bold text-ink">المنصة</p>
          <ul className="space-y-2 text-[13px] text-ink/60">
            <li><Link className="hover:text-gold" to="/grades">الصفوف الدراسية</Link></li>
            <li><Link className="hover:text-gold" to="/courses">الكورسات</Link></li>
            <li><Link className="hover:text-gold" to="/demo">وضع العرض التجريبي</Link></li>
            <li><Link className="hover:text-gold" to="/support">مركز المساعدة</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-[13px] font-bold text-ink">حسابك</p>
          <ul className="space-y-2 text-[13px] text-ink/60">
            <li><Link className="hover:text-gold" to="/login">تسجيل الدخول</Link></li>
            <li><Link className="hover:text-gold" to="/register">إنشاء حساب</Link></li>
            <li><Link className="hover:text-gold" to="/forgot">استعادة الحساب</Link></li>
            <li><Link className="hover:text-gold" to="/privacy">سياسة الخصوصية</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-[13px] font-bold text-ink">تواصل</p>
          <ul className="space-y-2 text-[13px] text-ink/60">
            <li className="flex items-center gap-2"><Icon name="phone" className="h-4 w-4 text-gold" /> {db.settings.contactPhone}</li>
            <li className="flex items-center gap-2"><Icon name="mail" className="h-4 w-4 text-gold" /> {db.settings.contactEmail}</li>
            <li className="flex items-center gap-2"><Icon name="building" className="h-4 w-4 text-gold" /> السنتر: العنوان يُضاف عند التشغيل</li>
            <li className="flex items-center gap-2 text-ink/40"><Icon name="support" className="h-4 w-4" /> واتساب: يُربط لاحقاً</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-[11.5px] text-muted sm:flex-row">
          <p>© 2026 أطلس — نسخة تجريبية للعرض. كل البيانات والأسعار والإحصائيات تجريبية.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-gold">الخصوصية</Link>
            <Link to="/terms" className="hover:text-gold">الشروط</Link>
            <span className="text-ink/40">كلمة مرور الحسابات التجريبية: {DEMO_PASSWORD}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

type NavItem = { to: string; label: string; icon: IconName };
type NavGroup = { title: string; items: NavItem[] };

const STUDENT_NAV: NavGroup[] = [
  { title: 'التعلم', items: [
    { to: '/app', label: 'لوحتي', icon: 'grid' },
    { to: '/app/courses', label: 'كورساتي', icon: 'book' },
    { to: '/app/homework', label: 'واجباتي', icon: 'file' },
    { to: '/app/exams', label: 'الامتحانات', icon: 'exam' },
    { to: '/app/calendar', label: 'التقويم الدراسي', icon: 'calendar' },
  ] },
  { title: 'أدوات الدراسات', items: [
    { to: '/app/atlas', label: 'الأطلس التفاعلي', icon: 'map' },
    { to: '/app/timeline', label: 'الخط الزمني', icon: 'clock' },
    { to: '/app/flashcards', label: 'البطاقات الذكية', icon: 'cards' },
  ] },
  { title: 'تقدمي', items: [
    { to: '/app/achievements', label: 'الإنجازات', icon: 'trophy' },
    { to: '/app/leaderboard', label: 'لوحة الأوائل', icon: 'chart' },
    { to: '/app/activity', label: 'سجل النشاط', icon: 'list' },
  ] },
  { title: 'الحساب', items: [
    { to: '/app/store', label: 'المتجر والاشتراك', icon: 'wallet' },
    { to: '/app/wallet', label: 'المحفظة والإيصالات', icon: 'money' },
    { to: '/app/subscriptions', label: 'اشتراكاتي', icon: 'shield' },
    { to: '/app/notifications', label: 'الإشعارات', icon: 'bell' },
    { to: '/app/support', label: 'الدعم الفني', icon: 'support' },
    { to: '/app/profile', label: 'الملف الشخصي', icon: 'user' },
  ] },
];

const TEACHER_NAV: NavGroup[] = [
  { title: 'الإدارة', items: [
    { to: '/teacher', label: 'لوحة التحكم', icon: 'grid' },
    { to: '/teacher/students', label: 'الطلاب', icon: 'users' },
    { to: '/teacher/subscriptions', label: 'الاشتراكات', icon: 'shield' },
  ] },
  { title: 'المحتوى', items: [
    { to: '/teacher/courses', label: 'الكورسات', icon: 'book' },
    { to: '/teacher/curriculum', label: 'الصفوف والمناهج', icon: 'list' },
    { to: '/teacher/lectures', label: 'المحاضرات والفيديوهات', icon: 'video' },
    { to: '/teacher/exams', label: 'الامتحانات', icon: 'exam' },
    { to: '/teacher/questions', label: 'بنك الأسئلة', icon: 'file' },
  ] },
  { title: 'التشغيل', items: [
    { to: '/teacher/center', label: 'السنتر', icon: 'building' },
    { to: '/teacher/codes', label: 'أكواد التفعيل', icon: 'qr' },
    { to: '/teacher/coupons', label: 'كوبونات الخصم', icon: 'sparkle' },
    { to: '/teacher/announcements', label: 'الإشعارات والإعلانات', icon: 'bell' },
    { to: '/teacher/support', label: 'الدعم الفني', icon: 'support' },
    { to: '/teacher/assistants', label: 'المساعدون', icon: 'users' },
  ] },
  { title: 'المتابعة', items: [
    { to: '/teacher/reports', label: 'التقارير', icon: 'chart' },
    { to: '/teacher/activity', label: 'سجل النشاط', icon: 'list' },
    { to: '/teacher/settings', label: 'إعدادات المنصة', icon: 'settings' },
  ] },
];

const PARENT_NAV: NavGroup[] = [
  { title: 'متابعة ابني', items: [
    { to: '/parent', label: 'نظرة عامة', icon: 'grid' },
    { to: '/parent/reports', label: 'تقارير التقدم', icon: 'chart' },
    { to: '/parent/attendance', label: 'الحضور والاشتراكات', icon: 'calendar' },
    { to: '/parent/notifications', label: 'الإشعارات', icon: 'bell' },
  ] },
];

const navFor = (role?: string) => (role === 'parent' ? PARENT_NAV : role === 'teacher' || role === 'assistant' ? TEACHER_NAV : STUDENT_NAV);

export function AppLayout() {
  const user = useCurrentUser();
  const db = useSyncExternalStore(subscribe, dbSnap);
  const nav = navFor(user?.role);
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const unread = unreadCount(db, user?.id);
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  if (!user) return null;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-4">
        <Link to="/"><Wordmark compact light /></Link>
        <button className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="إغلاق"><Icon name="close" className="h-4 w-4" /></button>
      </div>
      <div className="mx-3 mb-3 rounded-xl border border-white/10 bg-white/5 p-3">
        <p className="truncate text-[13px] font-bold text-white">{user.name}</p>
        <p className="mt-0.5 text-[11px] text-white/50">
          {user.role === 'student' ? db.grades.find((g) => g.id === user.gradeId)?.name : user.role === 'teacher' ? 'المدرس' : user.role === 'assistant' ? 'مساعد' : 'ولي أمر'}
        </p>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-4">
        {nav.map((group) => (
          <div key={group.title}>
            <p className="px-2.5 pb-1.5 text-[10px] font-bold tracking-widest text-white/35">{group.title}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/app' || item.to === '/teacher' || item.to === '/parent'}
                  className={({ isActive }) => cn('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                    isActive ? 'bg-gold/15 text-gold' : 'text-white/65 hover:bg-white/5 hover:text-white')}>
                  <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.to === '/app/notifications' && unread > 0 && <span className="ms-auto rounded-full bg-gold px-1.5 text-[10px] font-bold text-navy-deep">{unread}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button onClick={() => { signOut(); toast('تم تسجيل الخروج'); navigate('/'); }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-white/60 hover:bg-white/5 hover:text-white">
          <Icon name="logout" className="h-4 w-4" /> تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-64 bg-navy-deep lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-navy-deep/60" onClick={() => setOpen(false)} aria-label="إغلاق القائمة" />
          <aside className="absolute inset-y-0 end-0 w-72 bg-navy-deep shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:me-64">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <button className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setOpen(true)} aria-label="القائمة">
                <Icon name="menu" className="h-4.5 w-4.5" />
              </button>
              <Link to="/app/notifications" className="relative grid h-9 w-9 place-items-center rounded-lg border border-line text-ink/70 hover:border-gold hover:text-gold" aria-label="الإشعارات">
                <Icon name="bell" className="h-4.5 w-4.5" />
                {unread > 0 && <span className="absolute -top-1 -end-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-navy-deep">{unread}</span>}
              </Link>
              <ThemeToggle />
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" className="hidden text-[12px] text-ink/50 hover:text-gold sm:block">الصفحة الرئيسية</Link>
              <span className="hidden h-4 w-px bg-line sm:block" />
              <Link to={user.role === 'parent' ? '/parent' : user.role === 'student' ? '/app/profile' : '/teacher/settings'} className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-sand">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-navy text-[11px] font-bold text-white dark:bg-navy-soft">{user.name.slice(0, 2)}</span>
                <span className="hidden text-[12.5px] font-semibold text-ink sm:block">{user.name.split(' ').slice(0, 2).join(' ')}</span>
              </Link>
            </div>
          </div>
        </header>
        <main className="px-4 py-5 sm:px-6 sm:py-7"><Outlet /></main>
      </div>
    </div>
  );
}

export function PageHead({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[22px] text-ink sm:text-2xl">{title}</h1>
        {desc && <p className="mt-1 text-[13px] leading-6 text-ink/60">{desc}</p>}
      </div>
      {action}
    </div>
  );
}
