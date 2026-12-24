import type { MenuId } from './lib/data';
import MessagesPage from './pages/Messages';
import ProfilePage from './pages/Profile';
import { AdminSurvey, SurveyPage } from './pages/Survey';
import { HelpPage } from './pages/Help';
import { AdminAnnouncements, AdminCalendar, AnnouncementsPage, BadgesPage, CalendarPage } from './pages/Community';
import { AdminLog } from './pages/admin/Attempts';
import { AdminBackup } from './pages/admin/Backup';
import { AdminAttendance, AttendanceSheet } from './pages/admin/Attendance';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ExamReportPage } from './pages/admin/ExamReport';
import { PaperExamPage } from './pages/admin/PaperExam';
import { DEMO, useSession } from './lib/session';
import { AccountGate } from './pages/Account';
import { AdminRegistrations } from './pages/admin/Registrations';
import { AdminEnrolment } from './pages/admin/Enrolment';
import { AdminCourses } from './pages/admin/Builder';
import { Layout } from './components/Layout';
import Login from './pages/Login';
import { CoursePage, Courses, Dashboard, ModulePage, Programme } from './pages/Learn';
import ActivityPage from './pages/Activity';
import ActivitiesPage from './pages/Activities';
import { Exam, Results } from './pages/Exam';
import Certificate, { VerifyPage } from './pages/Certificate';
import { AdminCertificates, AdminExams } from './pages/admin/Exams';
import { AdminAnalytics, ParticipantRecordPage } from './pages/admin/Analytics';
import { AdminActivities, AdminLive, AdminBank, AdminCohorts, AdminGrading, AdminOverview, AdminParticipants, AdminSettings } from './pages/admin/Admin';

function Gate() {
  const { role, hiddenMenus } = useSession();
  const loc = useLocation();
  // Menus hidden by the professor also close their pages for participants.
  const H = (id: MenuId, el: JSX.Element) => role === 'participant' && hiddenMenus[id] ? <Navigate to="/" replace /> : el;
  const block = AccountGate();
  if (DEMO ? !role : block) return DEMO ? <Login /> : block;
  if (!role) return <Login />;
  // Exam reports print on their own page, without the menu.
  if (role === 'professor' && /^\/(report|sheet|record|paper)(\/|$)/.test(loc.pathname)) return <Routes><Route path="/record/:uid?" element={<ParticipantRecordPage />} /><Route path="/report/:examId/:uid?" element={<ExamReportPage />} /><Route path="/paper/:examId" element={<PaperExamPage />} /><Route path="/sheet/:date/:slot" element={<AttendanceSheet />} /></Routes>;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/courses" element={H('courses', <Courses />)} />
        <Route path="/activities" element={H('activities', <ActivitiesPage />)} />
        <Route path="/course/:courseId" element={H('courses', <CoursePage />)} />
        <Route path="/course/:courseId/programme" element={H('programme', <Programme />)} />
        <Route path="/course/:courseId/module/:moduleId" element={<ModulePage />} />
        <Route path="/course/:courseId/activity/:activityId" element={<ActivityPage />} />
        <Route path="/exam" element={H('exam', <Exam />)} />
        <Route path="/results" element={H('results', <Results />)} />
        <Route path="/certificate" element={H('certificate', <Certificate />)} />
        <Route path="/survey" element={H('survey', <SurveyPage />)} />
        <Route path="/help" element={H('help', <HelpPage />)} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/messages" element={H('messages', <MessagesPage />)} />
        <Route path="/announcements" element={H('announcements', <AnnouncementsPage />)} />
        <Route path="/calendar" element={H('calendar', <CalendarPage />)} />
        <Route path="/badges" element={H('badges', <BadgesPage />)} />
        {role === 'professor' && <>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/courses" element={<AdminCourses />} />
          <Route path="/admin/activities" element={<AdminActivities />} />
          <Route path="/admin/live" element={<AdminLive />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/survey" element={<AdminSurvey />} />
          <Route path="/admin/announcements" element={<AdminAnnouncements />} />
          <Route path="/admin/calendar" element={<AdminCalendar />} />
          <Route path="/admin/log" element={<AdminLog />} />
          <Route path="/admin/grading" element={<AdminGrading />} />
          <Route path="/admin/exams" element={<AdminExams />} />
          <Route path="/admin/exam-grading" element={<Navigate to="/admin/exams?tab=mark" replace />} />
          <Route path="/admin/certificates" element={<AdminCertificates />} />
          <Route path="/admin/registrations" element={<AdminRegistrations />} />
          <Route path="/admin/participants" element={<AdminParticipants />} />
          <Route path="/admin/enrolment" element={<AdminEnrolment />} />
          <Route path="/admin/bank" element={<AdminBank />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/cohorts" element={<AdminCohorts />} />
          <Route path="/admin/backup" element={<AdminBackup />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </>}
        <Route path="*" element={<Navigate to={role === 'professor' ? '/admin' : '/'} replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/verify/:number?" element={<VerifyPage />} />
        <Route path="/*" element={<Gate />} />
      </Routes>
    </HashRouter>
  );
}
