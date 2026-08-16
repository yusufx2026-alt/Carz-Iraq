import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { ProfileStatusEnum } from '@/types/database.types';

const STATUS_VARIANT: Record<ProfileStatusEnum, BadgeProps['variant']> = {
  ACTIVE: 'success',
  SUSPENDED: 'destructive',
  PENDING: 'warning',
  DEACTIVATED: 'outline',
};

/** Status is never conveyed by color alone -- always a dot + the status text (Prompt 17 §27). */
export function StatusBadge({ status }: { status: ProfileStatusEnum }) {
  const { t } = useTranslation();
  return (
    <Badge variant={STATUS_VARIANT[status]} dot>
      {t(`statuses.${status}`)}
    </Badge>
  );
}
