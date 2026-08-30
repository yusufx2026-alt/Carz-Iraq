import { CreditCard, Database, HardDrive, RefreshCw, Wifi, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePlatformHealth } from '@/features/dashboard/usePlatformHealth';
import type { HealthCheckResult, HealthStatus } from '@/services/platformHealth.service';

const STATUS_VARIANT: Record<HealthStatus, BadgeProps['variant']> = {
  HEALTHY: 'success',
  DEGRADED: 'warning',
  UNAVAILABLE: 'destructive',
  NOT_CONFIGURED: 'secondary',
};

function HealthCard({
  icon: Icon,
  label,
  result,
}: {
  icon: LucideIcon;
  label: string;
  result: HealthCheckResult | undefined;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </span>
      </div>
      {result ? (
        <>
          <Badge variant={STATUS_VARIANT[result.status]} dot>
            {t(`dashboard.health.status.${result.status}`)}
          </Badge>
          {result.latencyMs != null && (
            <span className="text-xs text-muted-foreground">
              {t('dashboard.health.latency', { ms: result.latencyMs })}
            </span>
          )}
        </>
      ) : (
        <Badge variant="secondary" dot>
          {t('common.loading')}
        </Badge>
      )}
    </div>
  );
}

/**
 * Every card here reflects a real round trip (see platformHealth.service.ts)
 * -- never a fabricated "all systems operational" banner. Payment Provider
 * is the one card that is always NOT_CONFIGURED, honestly, since no gateway
 * is integrated anywhere in this schema.
 */
export function PlatformHealthSection() {
  const { t } = useTranslation();
  const healthQuery = usePlatformHealth();
  const health = healthQuery.data;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">{t('dashboard.health.title')}</h2>
        <Button
          variant="outline"
          size="sm"
          loading={healthQuery.isFetching}
          onClick={() => void healthQuery.refetch()}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t('analytics.refresh')}
        </Button>
      </div>
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-5">
          <HealthCard
            icon={Database}
            label={t('dashboard.health.database')}
            result={health?.database}
          />
          <HealthCard
            icon={HardDrive}
            label={t('dashboard.health.storage')}
            result={health?.storage}
          />
          <HealthCard
            icon={Wifi}
            label={t('dashboard.health.realtime')}
            result={health?.realtime}
          />
          <HealthCard
            icon={Zap}
            label={t('dashboard.health.backendFunctions')}
            result={health?.backendFunctions}
          />
          <HealthCard
            icon={CreditCard}
            label={t('dashboard.health.paymentProvider')}
            result={health?.paymentProvider}
          />
        </CardContent>
      </Card>
    </div>
  );
}
