import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { CarRequestStatusEnum } from '@/types/database.types';

const VARIANT: Record<CarRequestStatusEnum, BadgeProps['variant']> = {
  OPEN: 'secondary',
  MATCHING: 'warning',
  RESPONSES_AVAILABLE: 'success',
  CLOSED: 'secondary',
  EXPIRED: 'destructive',
  CANCELLED: 'destructive',
};

export function CarRequestStatusBadge({ status }: { status: CarRequestStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`carRequestStatuses.${status}`)}
    </Badge>
  );
}
