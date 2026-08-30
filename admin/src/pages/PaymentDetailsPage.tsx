import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { PaymentStatusBadge } from '@/components/payments/payment-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/useAuth';
import { usePayment } from '@/features/payments/usePayment';
import { usePaymentMutations } from '@/features/payments/usePaymentMutations';
import type { PaymentDetail } from '@/services/payments.service';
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

function OverviewSection({ detail }: { detail: PaymentDetail }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';
  const { payment } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('payments.detail.overview')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <PaymentStatusBadge status={payment.status} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t('payments.detail.transactionId')} value={payment.id} />
          <Field
            label={t('payments.detail.amount')}
            value={formatCurrency(payment.amount, payment.currency, locale)}
          />
          <Field
            label={t('payments.detail.method')}
            value={t(`paymentMethods.${payment.method}`)}
          />
          <Field
            label={t('payments.detail.reference')}
            value={payment.external_reference || t('reports.detail.notProvided')}
          />
          <Field label={t('payments.detail.plan')} value={detail.planName || '—'} />
          <Field
            label={t('payments.detail.created')}
            value={new Date(payment.created_at).toLocaleString()}
          />
          {payment.paid_at && (
            <Field
              label={t('payments.detail.paidAt')}
              value={new Date(payment.paid_at).toLocaleString()}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ShowroomSection({ detail }: { detail: PaymentDetail }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('payments.detail.showroom')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('payments.detail.showroomName')} value={detail.showroomName || '—'} />
          <Field label={t('payments.detail.dealerName')} value={detail.dealerName || '—'} />
        </div>
        {detail.dealerId && (
          <Link to={`/dealers/${detail.dealerId}`}>
            <Button variant="outline" size="sm">
              {t('payments.detail.viewDealer')}
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

type Decision = 'SUCCEEDED' | 'FAILED' | 'REFUNDED';

function ActionsSection({ detail }: { detail: PaymentDetail }) {
  const { t } = useTranslation();
  const { isSuperAdmin } = useAuth();
  const { verify } = usePaymentMutations();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const { status } = detail.payment;

  if (!isSuperAdmin) return null;

  const canVerifyOrFail = status === 'PENDING';
  const canRefund = status === 'SUCCEEDED';
  if (!canVerifyOrFail && !canRefund) return null;

  function close() {
    setDecision(null);
    setNote('');
  }

  const dialogCopy: Record<
    Decision,
    {
      title: string;
      description: string;
      confirmLabel: string;
      successMessage: string;
      required: boolean;
    }
  > = {
    SUCCEEDED: {
      title: t('payments.detail.verifyTitle'),
      description: t('payments.detail.verifyDescription'),
      confirmLabel: t('payments.detail.verify'),
      successMessage: t('payments.detail.succeededSuccess'),
      required: false,
    },
    FAILED: {
      title: t('payments.detail.markFailedTitle'),
      description: t('payments.detail.markFailedDescription'),
      confirmLabel: t('payments.detail.markFailed'),
      successMessage: t('payments.detail.failedSuccess'),
      required: true,
    },
    REFUNDED: {
      title: t('payments.detail.refundTitle'),
      description: t('payments.detail.refundDescription'),
      confirmLabel: t('payments.detail.refund'),
      successMessage: t('payments.detail.refundedSuccess'),
      required: true,
    },
  };

  function confirm() {
    if (!decision) return;
    const successMessage = dialogCopy[decision].successMessage;
    verify.mutate(
      { paymentId: detail.payment.id, decision, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(successMessage);
          close();
        },
        onError: () => toast.error(t('payments.detail.mutationError')),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('payments.detail.actions')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {canVerifyOrFail && (
          <>
            <Button variant="outline" size="sm" onClick={() => setDecision('SUCCEEDED')}>
              {t('payments.detail.verify')}
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDecision('FAILED')}>
              {t('payments.detail.markFailed')}
            </Button>
          </>
        )}
        {canRefund && (
          <Button variant="destructive" size="sm" onClick={() => setDecision('REFUNDED')}>
            {t('payments.detail.refund')}
          </Button>
        )}

        <ConfirmDialog
          open={decision !== null}
          onClose={close}
          onConfirm={confirm}
          title={decision ? dialogCopy[decision].title : ''}
          description={decision ? dialogCopy[decision].description : ''}
          confirmLabel={decision ? dialogCopy[decision].confirmLabel : ''}
          variant={decision === 'SUCCEEDED' ? 'default' : 'destructive'}
          loading={verify.isPending}
          reason={{
            value: note,
            onChange: setNote,
            label: t('payments.detail.noteLabel'),
            required: decision ? dialogCopy[decision].required : false,
          }}
        />
      </CardContent>
    </Card>
  );
}

export function PaymentDetailsPage() {
  const { t } = useTranslation();
  const { paymentId } = useParams<{ paymentId: string }>();
  const paymentQuery = usePayment(paymentId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/payments"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('payments.detail.backToPayments')}
      </Link>

      <QueryBoundary query={paymentQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">{t('payments.detail.title')}</h1>

            <OverviewSection detail={detail} />
            <ShowroomSection detail={detail} />
            <ActionsSection detail={detail} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
