import { useTranslation } from 'react-i18next';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { UserRole } from '@/constants/roles';

const ROLE_VARIANT: Record<UserRole, BadgeProps['variant']> = {
  SUPER_ADMIN: 'default',
  ADMIN: 'default',
  DEALER_OWNER: 'secondary',
  DEALER_STAFF: 'secondary',
  CUSTOMER: 'outline',
};

export function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useTranslation();
  return <Badge variant={ROLE_VARIANT[role]}>{t(`roles.${role}`)}</Badge>;
}
