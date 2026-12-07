import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout, SiteLayout } from './components/Layout';
import { ToastProvider } from './components/ui';
import { useCurrentUser, homeFor } from './lib/auth';
import type { Role } from './data/types';

import Home from './pages/Home';
import { GradesPage, GradeDetailPage } from './pages/Grades';
import { CoursesPage, CoursePage } from './pages/Courses';
import { LoginPage, RegisterPage, ForgotPage, DemoPage } from './pages/Auth';
import { PrivacyPage, TermsPage } from './pages/Legal';
import { HelpPage } from './pages/Help';

import StudentDashboard from './pages/student/Dashboard';
import { MyCoursesPage, LecturePage } from './pages/student/Learn';
import { ExamsPage, ExamPage, ResultPage } from './pages/student/ExamFlow';
import { AtlasPage, TimelinePage, FlashcardsPage } from './pages/student/Tools';
import { AchievementsPage, LeaderboardPage, CalendarPage, ActivityPage } from './pages/student/Progress';
import { StorePage, WalletPage, SubscriptionsPage, NotificationsPage, ProfilePage, StudentSupportPage } from './pages/student/Account';

import TeacherDashboard from './pages/teacher/Dashboard';
import { CoursesAdmin, CourseEditor, LecturesAdmin } from './pages/teacher/Catalog';
import { ExamsAdmin, ExamEditor, QuestionsBank } from './pages/teacher/ExamsAdmin';
import { StudentsAdmin, SubscriptionsAdmin, AssistantsAdmin } from './pages/teacher/People';
import { CodesAdmin, CouponsAdmin, AnnouncementsAdmin } from './pages/teacher/Growth';
import { SupportAdmin, ReportsAdmin, ActivityAdmin, SettingsAdmin } from './pages/teacher/Ops';
import CenterAdmin from './pages/teacher/Center';
import CurriculumAdmin from './pages/teacher/Curriculum';

import ParentDashboard from './pages/parent/Parent';
import ParentNotifications from './pages/parent/Notifications';
import HomeworkPage from './pages/student/Homework';

function Guard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const user = useCurrentUser();
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-6xl text-gold">404</p>
      <h1 className="mt-4 font-display text-2xl">الصفحة غير موجودة</h1>
      <p className="mt-2 text-sm text-ink/60">الرابط الذي طلبته غير متاح في هذه النسخة التجريبية.</p>
      <a href="#/" className="btn-primary mt-6 inline-flex">العودة للرئيسية</a>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/grades" element={<GradesPage />} />
          <Route path="/grades/:gradeId" element={<GradeDetailPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CoursePage />} />
          <Route path="/support" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot" element={<ForgotPage />} />
        <Route path="/demo" element={<DemoPage />} />

        <Route path="/app" element={<Guard roles={['student']}><AppLayout /></Guard>}>
          <Route index element={<StudentDashboard />} />
          <Route path="courses" element={<MyCoursesPage />} />
          <Route path="homework" element={<HomeworkPage />} />
          <Route path="lecture/:lectureId" element={<LecturePage />} />
          <Route path="exams" element={<ExamsPage />} />
          <Route path="exam/:examId" element={<ExamPage />} />
          <Route path="result/:attemptId" element={<ResultPage />} />
          <Route path="atlas" element={<AtlasPage />} />
          <Route path="timeline" element={<TimelinePage />} />
          <Route path="flashcards" element={<FlashcardsPage />} />
          <Route path="achievements" element={<AchievementsPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="store" element={<StorePage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="support" element={<StudentSupportPage />} />
        </Route>

        <Route path="/teacher" element={<Guard roles={['teacher', 'assistant']}><AppLayout /></Guard>}>
          <Route index element={<TeacherDashboard />} />
          <Route path="courses" element={<CoursesAdmin />} />
          <Route path="courses/:courseId" element={<CourseEditor />} />
          <Route path="lectures" element={<LecturesAdmin />} />
          <Route path="exams" element={<ExamsAdmin />} />
          <Route path="exams/:examId" element={<ExamEditor />} />
          <Route path="questions" element={<QuestionsBank />} />
          <Route path="students" element={<StudentsAdmin />} />
          <Route path="subscriptions" element={<SubscriptionsAdmin />} />
          <Route path="codes" element={<CodesAdmin />} />
          <Route path="coupons" element={<CouponsAdmin />} />
          <Route path="announcements" element={<AnnouncementsAdmin />} />
          <Route path="assistants" element={<AssistantsAdmin />} />
          <Route path="support" element={<SupportAdmin />} />
          <Route path="reports" element={<ReportsAdmin />} />
          <Route path="activity" element={<ActivityAdmin />} />
          <Route path="settings" element={<SettingsAdmin />} />
          <Route path="center" element={<CenterAdmin />} />
          <Route path="curriculum" element={<CurriculumAdmin />} />
        </Route>

        <Route path="/parent" element={<Guard roles={['parent']}><AppLayout /></Guard>}>
          <Route index element={<ParentDashboard />} />
          <Route path="reports" element={<ParentDashboard tab="reports" />} />
          <Route path="attendance" element={<ParentDashboard tab="attendance" />} />
          <Route path="notifications" element={<ParentNotifications />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
