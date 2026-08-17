import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { ReportPriorityEnum } from '@/types/database.types';

const VARIANT: Record<ReportPriorityEnum, BadgeProps['variant']> = {
  LOW: 'outline',
  NORMAL: 'secondary',
  HIGH: 'warning',
  CRITICAL: 'destructive',
};

export function ReportPriorityBadge({ priority }: { priority: ReportPriorityEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[priority]} dot>
      {t(`reportPriorities.${priority}`)}
    </Badge>
  );
}
