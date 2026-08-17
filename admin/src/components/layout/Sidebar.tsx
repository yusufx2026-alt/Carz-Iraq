import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  Car,
  Flag,
  History,
  LayoutDashboard,
  ShieldCheck,
  Settings,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { to: '/users', labelKey: 'nav.users', icon: Users },
  { to: '/dealers', labelKey: 'nav.dealers', icon: Building2 },
  { to: '/vehicles', labelKey: 'nav.vehicles', icon: Car },
  { to: '/appointments', labelKey: 'nav.appointments', icon: Calendar },
  { to: '/reports', labelKey: 'nav.reports', icon: Flag },
  { to: '/notifications', labelKey: 'nav.notifications', icon: Bell },
  { to: '/activity', labelKey: 'nav.activity', icon: History },
  { to: '/audit', labelKey: 'nav.audit', icon: ShieldCheck },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
] as const;

export function Sidebar() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label="Admin navigation"
      className="flex w-60 shrink-0 flex-col gap-1 border-e border-border bg-card p-3"
    >
      <div className="flex items-center gap-2 px-2 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Car className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
        </div>
        <span className="text-sm font-semibold text-foreground">{t('app.name')}</span>
      </div>

      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={'end' in item ? item.end : false}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
              isActive && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary',
            )
          }
        >
          <item.icon className="h-4 w-4" aria-hidden="true" />
          {t(item.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
