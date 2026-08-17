import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
import type { AppointmentTypeEnum } from '@/types/database.types';

export function AppointmentTypeBadge({ type }: { type: AppointmentTypeEnum }) {
  const { t } = useTranslation();
  return <Badge variant="outline">{t(`appointmentTypes.${type}`)}</Badge>;
}
