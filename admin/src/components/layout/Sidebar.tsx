import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  Car,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Flag,
  History,
  Layers,
  LayoutDashboard,
  Receipt,
  Repeat,
  ShieldCheck,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { to: '/users', labelKey: 'nav.users', icon: Users },
  { to: '/dealers', labelKey: 'nav.dealers', icon: Building2 },
  { to: '/vehicles', labelKey: 'nav.vehicles', icon: Car },
  { to: '/car-requests', labelKey: 'nav.carRequests', icon: ClipboardList },
  { to: '/appointments', labelKey: 'nav.appointments', icon: Calendar },
  { to: '/reports', labelKey: 'nav.reports', icon: Flag },
  { to: '/plans', labelKey: 'nav.plans', icon: Layers },
  { to: '/subscriptions', labelKey: 'nav.subscriptions', icon: Repeat },
  { to: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { to: '/invoices', labelKey: 'nav.invoices', icon: Receipt },
  { to: '/notifications', labelKey: 'nav.notifications', icon: Bell },
  { to: '/activity', labelKey: 'nav.activity', icon: History },
  { to: '/audit', labelKey: 'nav.audit', icon: ShieldCheck },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
] as const;

const COLLAPSED_STORAGE_KEY = 'admin.sidebarCollapsed';

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    // Storage can be unavailable (private browsing, disabled cookies) --
    // collapsing is a convenience, not a requirement, so default to open.
    return false;
  }
}

export function Sidebar() {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(readStoredCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // Nothing to recover -- state still works for this session.
    }
  }, [collapsed]);

  return (
    <nav
      aria-label="Admin navigation"
      className={cn(
        'flex shrink-0 flex-col gap-1 border-e border-border bg-card p-3 transition-[width] duration-150',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className={cn('flex items-center gap-2 px-2 py-3', collapsed && 'justify-center px-0')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
          <Car className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
        </div>
        {!collapsed && (
          <span className="truncate text-sm font-semibold text-foreground">{t('app.name')}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? item.end : false}
            title={collapsed ? t(item.labelKey) : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                collapsed && 'justify-center px-0',
                isActive && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary',
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
          </NavLink>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setCollapsed((value) => !value)}
        aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
        title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
        className={cn(
          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
          collapsed && 'justify-center px-0',
        )}
      >
        {collapsed ? (
          <ChevronsRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <>
            <ChevronsLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('nav.collapseSidebar')}</span>
          </>
        )}
      </button>
    </nav>
  );
}
