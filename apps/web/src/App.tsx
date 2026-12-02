import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { SkeletonCard } from './components/UI';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OnboardingPage from './pages/OnboardingPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

import AppLayout from './components/AppLayout';
import VenueLayout from './components/VenueLayout';

const PitchPage = lazy(() => import('./pages/PitchPage'));
const MetricsPage = lazy(() => import('./pages/MetricsPage'));

const DashboardPage = lazy(() => import('./pages/app/DashboardPage'));
const GamesPage = lazy(() => import('./pages/app/GamesPage'));
const GameDetailPage = lazy(() => import('./pages/app/GameDetailPage'));
const CreateGamePage = lazy(() => import('./pages/app/CreateGamePage'));
const PlayersPage = lazy(() => import('./pages/app/PlayersPage'));
const VenuesPage = lazy(() => import('./pages/app/VenuesPage'));
const VenueDetailPage = lazy(() => import('./pages/app/VenueDetailPage'));
const SquadsPage = lazy(() => import('./pages/app/SquadsPage'));
const ChatPage = lazy(() => import('./pages/app/ChatPage'));
const LiveMapPage = lazy(() => import('./pages/app/LiveMapPage'));
const LadderPage = lazy(() => import('./pages/app/LadderPage'));
const WalletPage = lazy(() => import('./pages/app/WalletPage'));
const NotificationsPage = lazy(() => import('./pages/app/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/app/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/app/SettingsPage'));

const VenueDashboardPage = lazy(() => import('./pages/venue/VenueDashboardPage'));
const VenueManagePage = lazy(() => import('./pages/venue/VenueManagePage'));
const VenueSlotsPage = lazy(() => import('./pages/venue/VenueSlotsPage'));
const VenueBookingsPage = lazy(() => import('./pages/venue/VenueBookingsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function PageFallback() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <SkeletonCard lines={5} />
    </div>
  );
}

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: Array<'PLAYER' | 'VENUE_OWNER'>;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <SkeletonCard lines={4} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user.onboardingCompleted && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'VENUE_OWNER' ? '/venue' : '/app'} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/pitch" element={<PitchPage />} />
                  <Route path="/metrics" element={<MetricsPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute>
                        <OnboardingPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Player App */}
                  <Route
                    path="/app"
                    element={
                      <ProtectedRoute allowedRoles={['PLAYER']}>
                        <AppLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<DashboardPage />} />
                    <Route path="games" element={<GamesPage />} />
                    <Route path="games/new" element={<CreateGamePage />} />
                    <Route path="games/:id" element={<GameDetailPage />} />
                    <Route path="players" element={<PlayersPage />} />
                    <Route path="venues" element={<VenuesPage />} />
                    <Route path="venues/:id" element={<VenueDetailPage />} />
                    <Route path="squads" element={<SquadsPage />} />
                    <Route path="squads/:id" element={<SquadsPage />} />
                    <Route path="chat" element={<ChatPage />} />
                    <Route path="live" element={<LiveMapPage />} />
                    <Route path="ladder" element={<LadderPage />} />
                    <Route path="wallet" element={<WalletPage />} />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="u/:id" element={<ProfilePage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>

                  {/* Venue Partner Portal */}
                  <Route
                    path="/venue"
                    element={
                      <ProtectedRoute allowedRoles={['VENUE_OWNER']}>
                        <VenueLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<VenueDashboardPage />} />
                    <Route path="manage" element={<VenueManagePage />} />
                    <Route path="slots" element={<VenueSlotsPage />} />
                    <Route path="bookings" element={<VenueBookingsPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
