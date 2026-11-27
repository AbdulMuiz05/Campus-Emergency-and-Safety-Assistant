import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AuthLayout } from './components/layout/AuthLayout';
import { AppShell } from './components/layout/AppShell';
import { AdminShell } from './components/layout/AdminShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { SplashPage } from './pages/public/SplashPage';
import { OnboardingPage } from './pages/public/OnboardingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';

import { HomePage } from './pages/student/HomePage';
import { RequestsPage } from './pages/student/RequestsPage';
import { CampusMapPage } from './pages/student/CampusMapPage';
import { AlertsPage } from './pages/student/AlertsPage';
import { AlertDetailPage } from './pages/student/AlertDetailPage';
import { LostFoundHomePage } from './pages/student/LostFoundHomePage';
import { ItemDetailPage } from './pages/student/ItemDetailPage';
import { ReportItemPage } from './pages/student/ReportItemPage';
import { ContactsPage } from './pages/student/ContactsPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { EmergencyTypePage } from './pages/student/EmergencyTypePage';
import { EmergencyConfirmPage } from './pages/student/EmergencyConfirmPage';
import { MedicalHomePage } from './pages/student/MedicalHomePage';
import { MedicalFormPage } from './pages/student/MedicalFormPage';
import { FirstAidPage } from './pages/student/FirstAidPage';
import { SafetyTimerPage } from './pages/student/SafetyTimerPage';
import { ReportIncidentPage } from './pages/student/ReportIncidentPage';
import { IncidentDetailPage } from './pages/student/IncidentDetailPage';
import { RequestStatusPage } from './pages/student/RequestStatusPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SuccessPage } from './pages/SuccessPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { AdminDashboardPage } from './pages/admin/DashboardPage';
import { DispatchQueuePage } from './pages/admin/DispatchQueuePage';
import { DispatchDetailPage } from './pages/admin/DispatchDetailPage';
import { AdminIncidentsPage } from './pages/admin/AdminIncidentsPage';
import { AdminIncidentDetailPage } from './pages/admin/AdminIncidentDetailPage';
import { AdminClaimsPage } from './pages/admin/AdminClaimsPage';
import { AdminLostFoundPage } from './pages/admin/AdminLostFoundPage';
import { AdminAlertsPage } from './pages/admin/AdminAlertsPage';
import { AdminLocationsPage } from './pages/admin/AdminLocationsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

const STAFF_ROLES = ['security', 'medical', 'admin'] as const;
const ADMIN_ONLY = ['admin'] as const;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<SplashPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route
          path="/success"
          element={
            <ProtectedRoute>
              <SuccessPage />
            </ProtectedRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute roles={['student']}>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/home" element={<HomePage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/map" element={<CampusMapPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/alerts/:id" element={<AlertDetailPage />} />
          <Route path="/lost-found" element={<LostFoundHomePage />} />
          <Route path="/lost-found/report/lost" element={<ReportItemPage type="lost" />} />
          <Route path="/lost-found/report/found" element={<ReportItemPage type="found" />} />
          <Route path="/lost-found/:id" element={<ItemDetailPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/emergency" element={<EmergencyTypePage />} />
          <Route path="/emergency/confirm" element={<EmergencyConfirmPage />} />
          <Route path="/emergency/:id" element={<RequestStatusPage kind="emergency" />} />
          <Route path="/medical" element={<MedicalHomePage />} />
          <Route path="/medical/sos" element={<MedicalFormPage kind="sos" />} />
          <Route path="/medical/ambulance" element={<MedicalFormPage kind="ambulance" />} />
          <Route path="/medical/assistance" element={<MedicalFormPage kind="assistance" />} />
          <Route path="/medical/:id" element={<RequestStatusPage kind="medical" />} />
          <Route path="/first-aid" element={<FirstAidPage />} />
          <Route path="/safety-timer" element={<SafetyTimerPage />} />
          <Route path="/incidents/report" element={<ReportIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={[...STAFF_ROLES]}>
              <AdminShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="emergencies" element={<DispatchQueuePage kind="emergency" />} />
          <Route path="emergencies/:id" element={<DispatchDetailPage kind="emergency" />} />
          <Route path="medical" element={<DispatchQueuePage kind="medical" />} />
          <Route path="medical/:id" element={<DispatchDetailPage kind="medical" />} />
          <Route path="incidents" element={<AdminIncidentsPage />} />
          <Route path="incidents/:id" element={<AdminIncidentDetailPage />} />
          <Route path="claims" element={<AdminClaimsPage />} />
          <Route
            path="lost-found"
            element={
              <ProtectedRoute roles={[...ADMIN_ONLY]}>
                <AdminLostFoundPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="alerts"
            element={
              <ProtectedRoute roles={[...ADMIN_ONLY]}>
                <AdminAlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="locations"
            element={
              <ProtectedRoute roles={[...ADMIN_ONLY]}>
                <AdminLocationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="users"
            element={
              <ProtectedRoute roles={[...ADMIN_ONLY]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="audit"
            element={
              <ProtectedRoute roles={[...ADMIN_ONLY]}>
                <AdminAuditPage />
              </ProtectedRoute>
            }
          />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage backTo="/admin" />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
