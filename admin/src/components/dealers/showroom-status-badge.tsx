import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { ShowroomStatusEnum } from '@/types/database.types';

const VARIANT: Record<ShowroomStatusEnum, BadgeProps['variant']> = {
  DRAFT: 'outline',
  PENDING_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  SUSPENDED: 'destructive',
};

export function ShowroomStatusBadge({ status }: { status: ShowroomStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`showroomStatuses.${status}`)}
    </Badge>
  );
}
