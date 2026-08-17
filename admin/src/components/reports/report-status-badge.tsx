import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { ReportStatusEnum } from '@/types/database.types';

const VARIANT: Record<ReportStatusEnum, BadgeProps['variant']> = {
  OPEN: 'warning',
  UNDER_REVIEW: 'warning',
  INVESTIGATING: 'secondary',
  RESOLVED: 'success',
  REJECTED: 'destructive',
  ESCALATED: 'destructive',
  REOPENED: 'warning',
};

export function ReportStatusBadge({ status }: { status: ReportStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`reportStatuses.${status}`)}
    </Badge>
  );
}
