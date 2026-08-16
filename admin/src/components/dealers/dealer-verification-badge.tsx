import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { DealerVerificationStatusEnum } from '@/types/database.types';

const VARIANT: Record<DealerVerificationStatusEnum, BadgeProps['variant']> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  SUSPENDED: 'destructive',
};

export function DealerVerificationBadge({ status }: { status: DealerVerificationStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`dealerVerificationStatuses.${status}`)}
    </Badge>
  );
}
