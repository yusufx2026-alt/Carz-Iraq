import {
  Bell,
  Building2,
  Calendar,
  Car,
  Flag,
  KeyRound,
  Settings2,
  Store,
  Tag,
  Users,
} from 'lucide-react';

import type { ActivityCategory } from '@/constants/activityActions';

const ICON_BY_CATEGORY: Record<ActivityCategory, typeof Bell> = {
  USER: Users,
  DEALER: Building2,
  SHOWROOM: Store,
  VEHICLE: Car,
  APPOINTMENT: Calendar,
  CAR_REQUEST: Tag,
  REPORT: Flag,
  NOTIFICATION: Bell,
  AUTHENTICATION: KeyRound,
  SYSTEM: Settings2,
};

export function ActivityIcon({
  category,
  className,
}: {
  category: ActivityCategory;
  className?: string;
}) {
  const Icon = ICON_BY_CATEGORY[category];
  return <Icon className={className} aria-hidden="true" />;
}
