import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { SubscriptionStatusEnum } from '@/types/database.types';

const VARIANT: Record<SubscriptionStatusEnum, BadgeProps['variant']> = {
  TRIALING: 'warning',
  ACTIVE: 'success',
  PAST_DUE: 'destructive',
  SUSPENDED: 'destructive',
  CANCELED: 'secondary',
  EXPIRED: 'destructive',
};

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`subscriptionStatuses.${status}`)}
    </Badge>
  );
}
