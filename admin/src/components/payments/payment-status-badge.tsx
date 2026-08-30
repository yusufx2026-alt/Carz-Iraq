import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { PaymentStatusEnum } from '@/types/database.types';

const VARIANT: Record<PaymentStatusEnum, BadgeProps['variant']> = {
  PENDING: 'warning',
  SUCCEEDED: 'success',
  FAILED: 'destructive',
  REFUNDED: 'secondary',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`paymentStatuses.${status}`)}
    </Badge>
  );
}
