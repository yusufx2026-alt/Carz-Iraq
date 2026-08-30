import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { SubscriptionStatusBadge } from '@/components/subscriptions/subscription-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useSubscription } from '@/features/subscriptions/useSubscription';
import { useSubscriptionMutations } from '@/features/subscriptions/useSubscriptionMutations';
import type { SubscriptionDetail } from '@/services/subscriptions.service';
import { toast } from '@/stores/toastStore';
import { formatCurrency } from '@/utils/currency';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function OverviewSection({ detail }: { detail: SubscriptionDetail }) {
  const { t } = useTranslation();
  const { subscription } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('subscriptions.detail.overview')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SubscriptionStatusBadge status={subscription.status} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t('subscriptions.detail.plan')} value={detail.planName || '—'} />
          <Field
            label={t('subscriptions.detail.periodStart')}
            value={new Date(subscription.current_period_start).toLocaleDateString()}
          />
          <Field
            label={t('subscriptions.detail.periodEnd')}
            value={
              subscription.current_period_end
                ? new Date(subscription.current_period_end).toLocaleDateString()
                : '—'
            }
          />
          <Field
            label={t('subscriptions.detail.created')}
            value={new Date(subscription.created_at).toLocaleString()}
          />
          {subscription.canceled_at && (
            <Field
              label={t('subscriptions.detail.canceledAt')}
              value={new Date(subscription.canceled_at).toLocaleString()}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ShowroomSection({ detail }: { detail: SubscriptionDetail }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('subscriptions.detail.showroom')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={t('subscriptions.detail.showroomName')}
            value={detail.showroomName || '—'}
          />
          <Field label={t('subscriptions.detail.dealerName')} value={detail.dealerName || '—'} />
        </div>
        {detail.dealerId && (
          <Link to={`/dealers/${detail.dealerId}`}>
            <Button variant="outline" size="sm">
              {t('subscriptions.detail.viewDealer')}
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

function PaymentsSection({ detail }: { detail: SubscriptionDetail }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('subscriptions.detail.payments', { count: detail.payments.length })}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('subscriptions.detail.noPayments')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {detail.payments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-foreground">
                    {formatCurrency(payment.amount, payment.currency, locale)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t(`paymentMethods.${payment.method}`)} ·{' '}
                    {new Date(payment.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {t(`paymentStatuses.${payment.status}`)}
                  </span>
                  <Link to={`/payments/${payment.id}`}>
                    <Button variant="outline" size="sm">
                      {t('subscriptions.detail.viewPayment')}
                    </Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ActionsSection({ detail }: { detail: SubscriptionDetail }) {
  const { t } = useTranslation();
  const { suspend, cancel, reactivate } = useSubscriptionMutations();
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'cancel' | 'reactivate' | null>(
    null,
  );
  const { status } = detail.subscription;
  const isMutating = suspend.isPending || cancel.isPending || reactivate.isPending;

  const canSuspend = status === 'TRIALING' || status === 'ACTIVE' || status === 'PAST_DUE';
  const canReactivate = status === 'SUSPENDED' || status === 'PAST_DUE';
  const canCancel = status !== 'CANCELED' && status !== 'EXPIRED';

  if (!canSuspend && !canReactivate && !canCancel) return null;

  function runAction() {
    if (!confirmAction) return;
    const action = confirmAction;
    const subscriptionId = detail.subscription.id;
    const mutation = action === 'suspend' ? suspend : action === 'reactivate' ? reactivate : cancel;
    mutation.mutate(subscriptionId, {
      onSuccess: () => {
        toast.success(t(`subscriptions.detail.${action}Success`));
        setConfirmAction(null);
      },
      onError: () => toast.error(t('subscriptions.detail.mutationError')),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('subscriptions.detail.actions')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {canSuspend && (
          <Button variant="outline" size="sm" onClick={() => setConfirmAction('suspend')}>
            {t('subscriptions.detail.suspend')}
          </Button>
        )}
        {canReactivate && (
          <Button variant="outline" size="sm" onClick={() => setConfirmAction('reactivate')}>
            {t('subscriptions.detail.reactivate')}
          </Button>
        )}
        {canCancel && (
          <Button variant="destructive" size="sm" onClick={() => setConfirmAction('cancel')}>
            {t('subscriptions.detail.cancel')}
          </Button>
        )}

        <ConfirmDialog
          open={confirmAction !== null}
          onClose={() => setConfirmAction(null)}
          onConfirm={runAction}
          title={confirmAction ? t(`subscriptions.detail.${confirmAction}Title`) : ''}
          description={confirmAction ? t(`subscriptions.detail.${confirmAction}Description`) : ''}
          confirmLabel={confirmAction ? t(`subscriptions.detail.${confirmAction}`) : ''}
          variant={confirmAction === 'cancel' ? 'destructive' : 'default'}
          loading={isMutating}
        />
      </CardContent>
    </Card>
  );
}

export function SubscriptionDetailsPage() {
  const { t } = useTranslation();
  const { subscriptionId } = useParams<{ subscriptionId: string }>();
  const subscriptionQuery = useSubscription(subscriptionId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/subscriptions"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('subscriptions.detail.backToSubscriptions')}
      </Link>

      <QueryBoundary query={subscriptionQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">
              {detail.showroomName || t('subscriptions.detail.title')}
            </h1>

            <OverviewSection detail={detail} />
            <ShowroomSection detail={detail} />
            <ActionsSection detail={detail} />
            <PaymentsSection detail={detail} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
