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
import { AppointmentDetailsPage } from '@/pages/AppointmentDetailsPage';
import { AppointmentsPage } from '@/pages/AppointmentsPage';
import { AuditPage } from '@/pages/AuditPage';
import { CarRequestDetailsPage } from '@/pages/CarRequestDetailsPage';
import { CarRequestsPage } from '@/pages/CarRequestsPage';
import { CreateSystemNotificationPage } from '@/pages/CreateSystemNotificationPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DealerDetailsPage } from '@/pages/DealerDetailsPage';
import { DealersPage } from '@/pages/DealersPage';
import { InvoicesPage } from '@/pages/InvoicesPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { PaymentDetailsPage } from '@/pages/PaymentDetailsPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { PlanFormPage } from '@/pages/PlanFormPage';
import { PlansPage } from '@/pages/PlansPage';
import { ReportDetailsPage } from '@/pages/ReportDetailsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SubscriptionDetailsPage } from '@/pages/SubscriptionDetailsPage';
import { SubscriptionsPage } from '@/pages/SubscriptionsPage';
import { UserDetailsPage } from '@/pages/UserDetailsPage';
import { UsersPage } from '@/pages/UsersPage';
import { VehicleDetailsPage } from '@/pages/VehicleDetailsPage';
import { VehiclesPage } from '@/pages/VehiclesPage';

/**
 * Single navigation decision point, same principle as the mobile app's
 * Stack.Protected root layout: nothing downstream re-derives "am I allowed
 * here" independently. isLoading covers both "session not yet restored" and
 * "authenticated but profile/role not yet loaded" so a role-gated redirect
 * never fires on a still-unknown role.
 */
function RootGate() {
  useInitializeAuth();
  useLocaleSync();
  const { t } = useTranslation();
  const { isLoading, isAuthenticated, isSuperAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingState message={t('common.loading')} />
      </div>
    );
  }

  if (!isAuthenticated) return <LoginPage />;
  if (!isSuperAdmin) return <AccessDeniedPage />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="users/:userId" element={<UserDetailsPage />} />
        <Route path="dealers" element={<DealersPage />} />
        <Route path="dealers/:dealerId" element={<DealerDetailsPage />} />
        <Route path="vehicles" element={<VehiclesPage />} />
        <Route path="vehicles/:vehicleId" element={<VehicleDetailsPage />} />
        <Route path="car-requests" element={<CarRequestsPage />} />
        <Route path="car-requests/:requestId" element={<CarRequestDetailsPage />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="appointments/:appointmentId" element={<AppointmentDetailsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="reports/:reportId" element={<ReportDetailsPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="plans/new" element={<PlanFormPage />} />
        <Route path="plans/:planId/edit" element={<PlanFormPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="subscriptions/:subscriptionId" element={<SubscriptionDetailsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="payments/:paymentId" element={<PaymentDetailsPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="notifications/create" element={<CreateSystemNotificationPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="settings" element={<Navigate to="/settings/general" replace />} />
        <Route path="settings/:category" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <RootGate />
      </HashRouter>
      <Toaster />
    </QueryClientProvider>
  );
}
