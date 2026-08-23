/**
 * Collapsible, grouped Sidebar with dark/light mode toggle.
 * Groups collapse to icon-only when the sidebar is pinned narrow.
 * Each group is independently collapsible via a chevron toggle.
 */
import {
  BarChart3,
  Bell,
  Building2,
  Car,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  Flag,
  Heart,
  History,
  LayoutDashboard,
  Moon,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Users,
} from 'lucide-react';
import type { ParseKeys } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/utils/cn';

// ─── Nav structure ────────────────────────────────────────────────────────────

type NavLabelKey = ParseKeys<'common'>;

interface NavItem {
  to: string;
  labelKey: NavLabelKey;
  icon: React.ElementType;
  end?: boolean;
}

interface NavGroup {
  labelKey?: NavLabelKey; // undefined = ungrouped (rendered without header)
  items: NavItem[];
  defaultOpen?: boolean;
  collapsible?: boolean;
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
    ],
  },
  {
    labelKey: 'nav.users',
    collapsible: true,
    defaultOpen: true,
    items: [
      { to: '/users', labelKey: 'nav.users', icon: Users },
      { to: '/dealers', labelKey: 'nav.dealers', icon: Building2 },
      { to: '/showrooms', labelKey: 'nav.showrooms', icon: Car },
    ],
  },
  {
    labelKey: 'nav.vehicles',
    collapsible: true,
    defaultOpen: true,
    items: [
      { to: '/vehicles', labelKey: 'nav.vehicles', icon: Car },
      { to: '/brands', labelKey: 'nav.brands', icon: Tag },
      { to: '/car-requests', labelKey: 'nav.carRequests', icon: FileText },
    ],
  },
  {
    labelKey: 'nav.marketing',
    collapsible: true,
    defaultOpen: true,
    items: [
      { to: '/hero-carousel', labelKey: 'nav.heroCarousel', icon: Sparkles },
    ],
  },
  {
    labelKey: 'nav.reports',
    collapsible: true,
    defaultOpen: true,
    items: [
      { to: '/reports', labelKey: 'nav.reports', icon: Flag },
    ],
  },
  {
    labelKey: 'nav.plans',
    collapsible: true,
    defaultOpen: false,
    items: [
      { to: '/billing/plans', labelKey: 'nav.plans', icon: Receipt },
      { to: '/billing/subscriptions', labelKey: 'nav.subscriptions', icon: CreditCard },
      { to: '/billing/payments', labelKey: 'nav.payments', icon: CreditCard },
      { to: '/billing/invoices', labelKey: 'nav.invoices', icon: FileText },
    ],
  },
  {
    items: [
      { to: '/notifications', labelKey: 'nav.notifications', icon: Bell },
      { to: '/activity', labelKey: 'nav.activity', icon: History },
      { to: '/audit', labelKey: 'nav.audit', icon: ShieldCheck },
      { to: '/health', labelKey: 'health.title', icon: Heart },
      { to: '/settings', labelKey: 'nav.settings', icon: Settings },
    ],
  },
];


// ─── Group header ─────────────────────────────────────────────────────────────

function SidebarGroupHeader({
  labelKey,
  isOpen,
  onToggle,
  collapsible,
}: {
  labelKey: NavLabelKey;
  isOpen: boolean;
  onToggle: () => void;
  collapsible: boolean;
}) {
  const { t } = useTranslation();

  if (!collapsible) {
    return (
      <span className="px-3 pt-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {t(labelKey)}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between px-3 pt-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground"
    >
      {t(labelKey)}
      {isOpen ? (
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
      ) : (
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
      )}
    </button>
  );
}

// ─── Single nav link ──────────────────────────────────────────────────────────

function SidebarNavLink({ item }: { item: NavItem }) {
  const { t } = useTranslation();

  return (
    <NavLink
      to={item.to}
      end={item.end ?? false}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
          isActive && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary',
        )
      }
    >
      <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t(item.labelKey)}
    </NavLink>
  );
}

// ─── Main sidebar ─────────────────────────────────────────────────────────────

export function Sidebar() {
  const { t } = useTranslation();
  const { isDark, toggleTheme } = useTheme();

  // Track open/closed state for each group by index
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    NAV_GROUPS.forEach((group, i) => {
      initial[i] = group.defaultOpen !== false;
    });
    return initial;
  });

  const toggle = (index: number) => {
    setOpenGroups((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <nav
      aria-label="Admin navigation"
      className="flex w-100 shrink-0 flex-col gap-0.5 border-e border-border bg-card"
    >
      {/* Logo area */}
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
          <Car className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
        </div>
        <span className="text-sm font-semibold text-foreground">{t('app.name')}</span>
      </div>

      {/* Search shortcut */}
      <div className="px-3 pb-1">
        <NavLink
          to="/search"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:bg-accent hover:text-foreground',
              isActive && 'border-primary/40 bg-accent text-foreground',
            )
          }
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="flex-1">{((t('search.placeholder') || '').split(',')[0] ?? '').trim()}…</span>
          <kbd className="ml-auto rounded border border-border bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
            {t('search.shortcut')}
          </kbd>
        </NavLink>
      </div>

      {/* Nav groups — scrollable */}
      <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-3">
        {NAV_GROUPS.map((group, groupIndex) => {
          const isOpen = openGroups[groupIndex] ?? true;
          const showItems = !group.collapsible || isOpen;

          return (
            <div key={groupIndex} className="flex flex-col">
              {group.labelKey && (
                <SidebarGroupHeader
                  labelKey={group.labelKey}
                  isOpen={isOpen}
                  onToggle={() => toggle(groupIndex)}
                  collapsible={group.collapsible ?? false}
                />
              )}
              {showItems &&
                group.items.map((item) => <SidebarNavLink key={item.to} item={item} />)}
            </div>
          );
        })}
      </div>

      {/* Bottom actions: theme toggle */}
      <div className="border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? t('theme.toggleLight') : t('theme.toggleDark')}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {isDark ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
          {isDark ? t('theme.toggleLight') : t('theme.toggleDark')}
        </button>
      </div>
    </nav>
  );
}
