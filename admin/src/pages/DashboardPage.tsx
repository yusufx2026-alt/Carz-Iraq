import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  Car,
  ClipboardList,
  Clock,
  CreditCard,
  Eye,
  Flag,
  Layers,
  Repeat,
  Store,
  UserX,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ActivityIcon } from '@/components/activity/activity-icon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { PlatformHealthSection } from '@/components/dashboard/platform-health-section';
import type { LanguageCode } from '@/constants/languages';
import { useAuth } from '@/features/auth/useAuth';
import { useDashboardStats } from '@/features/dashboard/useDashboardStats';
import { useRevenueAnalytics } from '@/features/analytics/useRevenueAnalytics';
import { useNotificationStatistics } from '@/features/notifications/useNotificationStatistics';
import { useRecentActivity } from '@/features/activity/useRecentActivity';
import type { DashboardStats } from '@/services/dashboard.service';
import { formatCurrency } from '@/utils/currency';

function StatsGrid({ stats }: { stats: DashboardStats }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StatCard
        icon={Users}
        label={t('dashboard.totalUsers')}
        value={stats.totalUsers}
        to="/users"
      />
      <StatCard
        icon={Building2}
        label={t('dashboard.totalDealers')}
        value={stats.totalDealers}
        to="/dealers"
      />
      <StatCard icon={Store} label={t('dashboard.totalShowrooms')} value={stats.totalShowrooms} />
      <StatCard
        icon={Car}
        label={t('dashboard.totalVehicles')}
        value={stats.totalVehicles}
        to="/vehicles"
      />
      <StatCard
        icon={Clock}
        label={t('dashboard.pendingReviews')}
        value={stats.pendingVehicleReviews}
        to="/vehicles?status=PENDING_REVIEW"
      />
    </div>
  );
}

function ReportsSection({ stats }: { stats: DashboardStats }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">{t('dashboard.reportsSection')}</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={Flag}
          label={t('dashboard.openReports')}
          value={stats.openReports}
          to="/reports?status=OPEN"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dashboard.highPriorityReports')}
          value={stats.highPriorityReports}
          to="/reports?priority=HIGH"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dashboard.criticalReports')}
          value={stats.criticalReports}
          to="/reports?priority=CRITICAL"
        />
        <StatCard
          icon={UserX}
          label={t('dashboard.unassignedReports')}
          value={stats.unassignedReports}
          to="/reports?assigned=none"
        />
      </div>
    </div>
  );
}

function AppointmentsSection({ stats }: { stats: DashboardStats }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">
        {t('dashboard.appointmentsSection')}
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={Calendar}
          label={t('dashboard.pendingAppointments')}
          value={stats.pendingAppointments}
          to="/appointments?status=PENDING"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dashboard.appointmentConflicts')}
          value={stats.appointmentConflicts}
          to="/appointments?conflicts=1"
        />
      </div>
    </div>
  );
}

/**
 * Revenue is never combined across currencies (no FX table exists anywhere
 * in this schema -- same discipline as the Revenue Analytics page), so this
 * renders one card per currency that actually has SUCCEEDED payments in the
 * last 30 days, and an honest empty note when neither does, rather than a
 * fabricated $0 card.
 */
function BillingSnapshotSection({
  stats,
  isSuperAdmin,
}: {
  stats: DashboardStats;
  isSuperAdmin: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as LanguageCode;
  const [dateTo] = useState(() => new Date());
  const [dateFrom] = useState(() => new Date(dateTo.getTime() - 30 * 24 * 60 * 60 * 1000));
  const revenueQuery = useRevenueAnalytics(dateFrom, dateTo, { enabled: isSuperAdmin });
  const currencies = Object.keys(revenueQuery.data?.total_revenue ?? {});

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">{t('dashboard.billingSection')}</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={Repeat}
          label={t('dashboard.activeSubscriptions')}
          value={stats.activeSubscriptions}
          to="/subscriptions?status=ACTIVE"
        />
        <StatCard
          icon={ClipboardList}
          label={t('dashboard.openCarRequests')}
          value={stats.openCarRequests}
          to="/car-requests"
        />
        {isSuperAdmin &&
          (revenueQuery.isPending ? (
            <div className="col-span-2 flex items-center rounded-lg border border-border p-5 text-sm text-muted-foreground">
              {t('common.loading')}
            </div>
          ) : revenueQuery.isError ? (
            <div className="col-span-2 flex items-center rounded-lg border border-border p-5 text-sm text-destructive">
              {t('dashboard.revenueLoadError')}
            </div>
          ) : currencies.length === 0 ? (
            <div className="col-span-2 flex items-center rounded-lg border border-border p-5 text-sm text-muted-foreground">
              {t('dashboard.noRecentRevenue')}
            </div>
          ) : (
            currencies.map((currency) => (
              <StatCard
                key={currency}
                icon={CreditCard}
                label={t('dashboard.revenue30d', { currency })}
                value={revenueQuery.data?.total_revenue[currency] ?? 0}
                formatValue={(value) => formatCurrency(value, currency as 'USD' | 'IQD', locale)}
                to="/payments"
              />
            ))
          ))}
      </div>
    </div>
  );
}

function QuickActionsSection() {
  const { t } = useTranslation();
  const actions = [
    {
      icon: Eye,
      label: t('dashboard.quickActions.reviewDealers'),
      to: '/dealers?verificationStatus=PENDING',
    },
    {
      icon: Car,
      label: t('dashboard.quickActions.reviewVehicles'),
      to: '/vehicles?status=PENDING_REVIEW',
    },
    { icon: Flag, label: t('dashboard.quickActions.viewReports'), to: '/reports?status=OPEN' },
    { icon: Layers, label: t('dashboard.quickActions.managePlans'), to: '/plans' },
    {
      icon: CreditCard,
      label: t('dashboard.quickActions.viewPayments'),
      to: '/payments?status=PENDING',
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">{t('dashboard.quickActions.title')}</h2>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Link key={action.to} to={action.to}>
            <Button variant="outline" size="sm">
              <action.icon className="h-4 w-4" aria-hidden="true" />
              {action.label}
            </Button>
          </Link>
        ))}
      </div>
    </div>
  );
}

function NotificationsSection() {
  const { t } = useTranslation();
  const statsQuery = useNotificationStatistics();
  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">
        {t('dashboard.notificationsSection')}
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard
          icon={Bell}
          label={t('dashboard.unreadNotifications')}
          value={stats?.unread ?? 0}
          to="/notifications"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dashboard.highPriorityNotifications')}
          value={stats?.highPriority ?? 0}
          to="/notifications"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dashboard.criticalNotifications')}
          value={stats?.critical ?? 0}
          to="/notifications"
        />
      </div>
    </div>
  );
}

function RecentActivitySection() {
  const { t } = useTranslation();
  const activityQuery = useRecentActivity(5);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">{t('dashboard.recentActivity')}</h2>
        <Link to="/activity">
          <Button variant="outline" size="sm">
            {t('dashboard.viewAllActivity')}
          </Button>
        </Link>
      </div>
      <Card>
        <CardContent className="p-0">
          {activityQuery.isPending ? (
            <p className="p-4 text-sm text-muted-foreground">{t('common.loading')}</p>
          ) : !activityQuery.data || activityQuery.data.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">{t('dashboard.noRecentActivity')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {activityQuery.data.map(({ entry, category, actorName }) => (
                <li key={entry.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <ActivityIcon
                    category={category}
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-foreground">{entry.action}</span>
                    <span className="text-xs text-muted-foreground">
                      {actorName || t('actorTypes.SYSTEM')}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(entry.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { profile, isSuperAdmin } = useAuth();
  const statsQuery = useDashboardStats();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('dashboard.title')}</h1>
        {profile && (
          <p className="text-sm text-muted-foreground">
            {t('dashboard.welcomeBack', { name: profile.full_name || profile.id })}
          </p>
        )}
      </div>

      <QueryBoundary query={statsQuery} loadingMessage={t('common.loading')}>
        {(stats) => (
          <div className="flex flex-col gap-6">
            <StatsGrid stats={stats} />
            <QuickActionsSection />
            <PlatformHealthSection />
            <BillingSnapshotSection stats={stats} isSuperAdmin={isSuperAdmin} />
            <AppointmentsSection stats={stats} />
            <ReportsSection stats={stats} />
            <NotificationsSection />
            <RecentActivitySection />
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
