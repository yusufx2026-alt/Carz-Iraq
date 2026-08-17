import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { AppointmentStatusEnum } from '@/types/database.types';

const VARIANT: Record<AppointmentStatusEnum, BadgeProps['variant']> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  RESCHEDULED: 'warning',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
  DECLINED: 'destructive',
  NO_SHOW: 'destructive',
};

export function AppointmentStatusBadge({ status }: { status: AppointmentStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} dot>
      {t(`appointmentStatuses.${status}`)}
    </Badge>
  );
}
