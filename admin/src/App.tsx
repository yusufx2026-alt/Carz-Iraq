import '@/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AppLayout } from '@/components/layout/AppLayout';
import { LoadingState } from '@/components/ui/loading-state';
import { Toaster } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useInitializeAuth } from '@/features/auth/useInitializeAuth';
import { useLocaleSync } from '@/hooks/useLocaleSync';
import { queryClient } from '@/lib/queryClient';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';
import { ActivityPage } from '@/pages/ActivityPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { AuditPage } from '@/pages/AuditPage';
import { BrandsPage } from '@/pages/BrandsPage';
import { CarRequestDetailsPage } from '@/pages/CarRequestDetailsPage';
import { CarRequestsPage } from '@/pages/CarRequestsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DealerDetailsPage } from '@/pages/DealerDetailsPage';
import { DealersPage } from '@/pages/DealersPage';
import { HeroCarouselPage } from '@/pages/HeroCarouselPage';
import { InvoicesPage } from '@/pages/InvoicesPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { PlansPage } from '@/pages/PlansPage';
import { PlatformHealthPage } from '@/pages/PlatformHealthPage';
import { ReportDetailsPage } from '@/pages/ReportDetailsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ShowroomsPage } from '@/pages/ShowroomsPage';
import { SubscriptionsPage } from '@/pages/SubscriptionsPage';
import { UserDetailsPage } from '@/pages/UserDetailsPage';
import { UsersPage } from '@/pages/UsersPage';
import { VehicleDetailsPage } from '@/pages/VehicleDetailsPage';
import { VehiclesPage } from '@/pages/VehiclesPage';

function RootGate() {
  const { isSuperAdmin, isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return <LoadingState message={t('common.loading')} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/access-denied" replace />;
  }

  return <AppLayout />;
}

/**
 * /login has no reactive guard of its own, unlike the "/" tree (RootGate
 * above) -- without this, a successful login flips isAuthenticated but
 * nothing ever navigates away from /login, since LoginPage's own onSubmit
 * doesn't navigate either. Mirrors RootGate's isLoading/isAuthenticated
 * check so both directions (staying logged in and just having logged in)
 * land back on "/" reactively.
 */
function LoginRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return <LoadingState message={t('common.loading')} />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <LoginPage />;
}

export function App() {
  useInitializeAuth();
  useLocaleSync();

  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/access-denied" element={<AccessDeniedPage />} />

          <Route path="/" element={<RootGate />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:id" element={<UserDetailsPage />} />
            <Route path="dealers" element={<DealersPage />} />
            <Route path="dealers/:id" element={<DealerDetailsPage />} />
            <Route path="showrooms" element={<ShowroomsPage />} />
            <Route path="vehicles" element={<VehiclesPage />} />
            <Route path="vehicles/:id" element={<VehicleDetailsPage />} />
            <Route path="brands" element={<BrandsPage />} />
            <Route path="car-requests" element={<CarRequestsPage />} />
            <Route path="car-requests/:id" element={<CarRequestDetailsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="reports/:id" element={<ReportDetailsPage />} />

            {/* Content & Marketing */}
            <Route path="hero-carousel" element={<HeroCarouselPage />} />
            <Route path="marketing/hero-carousel" element={<HeroCarouselPage />} />
            <Route path="content/hero-carousel" element={<HeroCarouselPage />} />
            
            {/* Plans & Monetization */}
            <Route path="plans" element={<PlansPage />} />
            <Route path="subscriptions" element={<SubscriptionsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="billing/plans" element={<PlansPage />} />
            <Route path="billing/subscriptions" element={<SubscriptionsPage />} />
            <Route path="billing/payments" element={<PaymentsPage />} />
            <Route path="billing/invoices" element={<InvoicesPage />} />

            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="health" element={<PlatformHealthPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </HashRouter>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;