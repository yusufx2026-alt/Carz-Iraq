import {
  AlertTriangle,
  Building2,
  Calendar,
  Car,
  Clock,
  Flag,
  Store,
  UserX,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { useAuth } from '@/features/auth/useAuth';
import { useDashboardStats } from '@/features/dashboard/useDashboardStats';
import type { DashboardStats } from '@/services/dashboard.service';

function StatCard({
  icon: Icon,
  label,
  value,
  to,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  to?: string;
}) {
  const content = (
    <Card className="p-5">
      <CardHeader className="flex-row items-center justify-between gap-4 p-0">
        <CardTitle className="p-0">{label}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent className="p-0 pt-3">
        <p className="text-2xl font-semibold text-foreground">{value.toLocaleString()}</p>
      </CardContent>
    </Card>
  );

  return to ? (
    <Link to={to} className="block rounded-lg transition-transform hover:-translate-y-0.5">
      {content}
    </Link>
  ) : (
    content
  );
}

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

export function DashboardPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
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
            <AppointmentsSection stats={stats} />
            <ReportsSection stats={stats} />
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
