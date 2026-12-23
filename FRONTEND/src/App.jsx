import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ConfigProvider } from './context/ConfigContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import PublicLayout from './components/layout/PublicLayout';
import AdminLayout from './components/layout/AdminLayout';
import SplashScreen from './components/common/SplashScreen';
import { LoadingSpinner } from './components/common/LoadingState';

const HomePage = lazy(() => import('./pages/HomePage'));
const ApplyPage = lazy(() => import('./pages/ApplyPage'));
const ConfirmationPage = lazy(() => import('./pages/ConfirmationPage'));
const TrackPage = lazy(() => import('./pages/TrackPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'));
const AdminApplicationsPage = lazy(() => import('./pages/admin/AdminApplicationsPage'));
const AdminApplicationDetailPage = lazy(() => import('./pages/admin/AdminApplicationDetailPage'));
const AdminInterviewsPage = lazy(() => import('./pages/admin/AdminInterviewsPage'));
const AdminDepartmentsPage = lazy(() => import('./pages/admin/AdminDepartmentsPage'));
const AdminContentPage = lazy(() => import('./pages/admin/AdminContentPage'));
const AdminNotificationsPage = lazy(() => import('./pages/admin/AdminNotificationsPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#030305] flex items-center justify-center">
        <LoadingSpinner label="Verifying Admin Session..." />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);

  return (
    <AuthProvider>
      <ConfigProvider>
        <AnimatePresence mode="wait">
          {showSplash && <SplashScreen key="splash" onComplete={handleSplashComplete} />}
        </AnimatePresence>
        <ScrollToTop />
        <Suspense fallback={<LoadingSpinner label="Loading..." />}>
          <Routes>
            {/* Public Candidate Experience */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/apply" element={<ApplyPage />} />
              <Route path="/confirmation" element={<ConfirmationPage />} />
              <Route path="/track" element={<TrackPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Admin Login */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="applications" element={<AdminApplicationsPage />} />
              <Route path="applications/:applicationId" element={<AdminApplicationDetailPage />} />
              <Route path="interviews" element={<AdminInterviewsPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
            </Route>
          </Routes>
        </Suspense>
      </ConfigProvider>
    </AuthProvider>
  );
}
