import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { ParentLayout } from '@/components/layout/ParentLayout';
import { TeacherLayout } from '@/components/layout/TeacherLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LegalLayout } from '@/components/layout/LegalLayout';
import { Logo } from '@/components/shared/Logo';

// Public
const HomePage = lazy(() => import('@/pages/HomePage'));

// Auth
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'));

// Parent
const ParentDashboard = lazy(() => import('@/pages/parent/ParentDashboard'));
const ApplicationsList = lazy(() => import('@/pages/parent/ApplicationsList'));
const ApplicationForm = lazy(() => import('@/pages/parent/ApplicationForm'));
const ApplicationDetail = lazy(() => import('@/pages/parent/ApplicationDetail'));
const ParentProgress = lazy(() => import('@/pages/parent/ParentProgress'));
const ParentPayments = lazy(() => import('@/pages/parent/ParentPayments'));
const ParentMeetings = lazy(() => import('@/pages/parent/ParentMeetings'));
const ParentTrips = lazy(() => import('@/pages/parent/ParentTrips'));
const TripDetail = lazy(() => import('@/pages/parent/TripDetail'));

// Teacher
const TeacherDashboard = lazy(() => import('@/pages/teacher/TeacherDashboard'));
const TeacherLearners = lazy(() => import('@/pages/teacher/TeacherLearners'));
const TeacherLearnerProfile = lazy(() => import('@/pages/teacher/TeacherLearnerProfile'));
const TeacherMarks = lazy(() => import('@/pages/teacher/TeacherMarks'));
const TeacherMeetings = lazy(() => import('@/pages/teacher/TeacherMeetings'));
const TeacherTrips = lazy(() => import('@/pages/teacher/TeacherTrips'));
const TeacherReports = lazy(() => import('@/pages/teacher/TeacherReports'));

// Admin
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminApplications = lazy(() => import('@/pages/admin/AdminApplications'));
const AdminLearners = lazy(() => import('@/pages/admin/AdminLearners'));
const AdminLearnerProfile = lazy(() => import('@/pages/admin/AdminLearnerProfile'));
const AdminClasses = lazy(() => import('@/pages/admin/AdminClasses'));
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'));
const AdminTrips = lazy(() => import('@/pages/admin/AdminTrips'));
const AdminPayments = lazy(() => import('@/pages/admin/AdminPayments'));
const AdminReports = lazy(() => import('@/pages/admin/AdminReports'));

// Staff (admin + teacher shared)
const StaffTripDetail = lazy(() => import('@/pages/staff/StaffTripDetail'));

// Legal
const AboutPage = lazy(() => import('@/pages/legal/AboutPage'));
const PrivacyPolicy = lazy(() => import('@/pages/legal/PrivacyPolicy'));
const TermsConditions = lazy(() => import('@/pages/legal/TermsConditions'));
const DisclaimerPage = lazy(() => import('@/pages/legal/DisclaimerPage'));

function PageLoader() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="animate-pulse-soft"><Logo size={40} /></div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public landing */}
        <Route path="/" element={<HomePage />} />

        {/* Auth */}
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Public legal (auth-aware header) */}
        <Route element={<LegalLayout />}>
          <Route path="/legal/about" element={<AboutPage />} />
          <Route path="/legal/privacy" element={<PrivacyPolicy />} />
          <Route path="/legal/terms" element={<TermsConditions />} />
          <Route path="/legal/disclaimer" element={<DisclaimerPage />} />
        </Route>

        {/* Parent */}
        <Route element={<ProtectedRoute allow={['parent']}><ParentLayout /></ProtectedRoute>}>
          <Route path="/parent" element={<ParentDashboard />} />
          <Route path="/parent/applications" element={<ApplicationsList />} />
          <Route path="/parent/applications/new" element={<ApplicationForm />} />
          <Route path="/parent/applications/:id" element={<ApplicationDetail />} />
          <Route path="/parent/progress" element={<ParentProgress />} />
          <Route path="/parent/payments" element={<ParentPayments />} />
          <Route path="/parent/meetings" element={<ParentMeetings />} />
          <Route path="/parent/trips" element={<ParentTrips />} />
          <Route path="/parent/trips/:id" element={<TripDetail />} />
        </Route>

        {/* Teacher */}
        <Route element={<ProtectedRoute allow={['teacher']}><TeacherLayout /></ProtectedRoute>}>
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/learners" element={<TeacherLearners />} />
          <Route path="/teacher/learners/:id" element={<TeacherLearnerProfile />} />
          <Route path="/teacher/marks" element={<TeacherMarks />} />
          <Route path="/teacher/meetings" element={<TeacherMeetings />} />
          <Route path="/teacher/trips" element={<TeacherTrips />} />
          <Route path="/teacher/trips/:id" element={<StaffTripDetail />} />
          <Route path="/teacher/reports" element={<TeacherReports />} />
        </Route>

        {/* Admin */}
        <Route element={<ProtectedRoute allow={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/applications" element={<AdminApplications />} />
          <Route path="/admin/learners" element={<AdminLearners />} />
          <Route path="/admin/learners/:id" element={<AdminLearnerProfile />} />
          <Route path="/admin/classes" element={<AdminClasses />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/trips" element={<AdminTrips />} />
          <Route path="/admin/trips/:id" element={<StaffTripDetail />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          {/*
            Academic sub-report reuses TeacherReports.  Enrolment + trips
            "dashboards" link to the Learners and Trips pages directly from
            the AdminReports cards — no looping sub-routes.
          */}
          <Route path="/admin/reports/academic" element={<TeacherReports />} />
        </Route>

        {/* 404 — fall back to public home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}