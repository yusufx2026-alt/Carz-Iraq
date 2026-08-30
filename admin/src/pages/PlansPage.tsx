import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { usePlans } from '@/features/plans/usePlans';
import type { SubscriptionPlan } from '@/services/plans.service';
import { formatCurrency } from '@/utils/currency';

function FeatureRow({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm text-foreground">
      <span className="h-1 w-1 shrink-0 rounded-full bg-success" aria-hidden="true" />
      {label}
    </li>
  );
}

function PlanCard({ plan }: { plan: SubscriptionPlan }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
            <p className="text-xs text-muted-foreground">{plan.code}</p>
          </div>
          <Badge variant={plan.is_active ? 'success' : 'secondary'} dot>
            {plan.is_active ? t('plans.active') : t('plans.inactive')}
          </Badge>
        </div>

        <p className="text-lg font-semibold text-foreground">
          {formatCurrency(plan.price_amount, plan.price_currency, locale)}{' '}
          <span className="text-xs font-normal text-muted-foreground">
            / {t(`billingIntervals.${plan.billing_interval}`)}
          </span>
        </p>

        {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}

        <ul className="flex flex-col gap-1.5 border-t border-border pt-3">
          <FeatureRow
            label={
              plan.max_active_listings == null
                ? t('plans.features.listingsUnlimited')
                : t('plans.features.listings', { count: plan.max_active_listings })
            }
          />
          <FeatureRow
            label={
              plan.max_branches == null
                ? t('plans.features.branchesUnlimited')
                : t('plans.features.branches', { count: plan.max_branches })
            }
          />
          <FeatureRow
            label={
              plan.max_staff == null
                ? t('plans.features.staffUnlimited')
                : t('plans.features.staff', { count: plan.max_staff })
            }
          />
        </ul>

        <Link to={`/plans/${plan.id}/edit`} className="self-end">
          <Button variant="outline" size="sm">
            {t('plans.edit')}
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export function PlansPage() {
  const { t } = useTranslation();
  const plansQuery = usePlans();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{t('plans.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('plans.subtitle')}</p>
        </div>
        <Link to="/plans/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('plans.addPlan')}
          </Button>
        </Link>
      </div>

      {plansQuery.isPending ? (
        <LoadingState message={t('common.loading')} />
      ) : plansQuery.isError ? (
        <ErrorState error={plansQuery.error} onRetry={() => void plansQuery.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plansQuery.data.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>
      )}
    </div>
  );
}
