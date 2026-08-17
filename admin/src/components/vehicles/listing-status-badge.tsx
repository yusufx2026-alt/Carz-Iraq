import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { ListingStatusEnum } from '@/types/database.types';

const VARIANT: Record<ListingStatusEnum, BadgeProps['variant']> = {
  DRAFT: 'outline',
  PENDING_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  PUBLISHED: 'success',
  RESERVED: 'warning',
  SOLD: 'secondary',
  SUSPENDED: 'destructive',
  ARCHIVED: 'outline',
};

export function ListingStatusBadge({ status }: { status: ListingStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`listingStatuses.${status}`)}
    </Badge>
  );
}
