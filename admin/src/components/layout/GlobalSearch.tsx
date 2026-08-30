import {
  Building2,
  Calendar,
  Car,
  ClipboardList,
  Search,
  Store,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { AppointmentStatusBadge } from '@/components/appointments/appointment-status-badge';
import { CarRequestStatusBadge } from '@/components/car-requests/car-request-status-badge';
import { DealerVerificationBadge } from '@/components/dealers/dealer-verification-badge';
import { ShowroomStatusBadge } from '@/components/dealers/showroom-status-badge';
import { PaymentStatusBadge } from '@/components/payments/payment-status-badge';
import { RoleBadge } from '@/components/users/role-badge';
import { ListingStatusBadge } from '@/components/vehicles/listing-status-badge';
import { useGlobalSearch } from '@/features/search/useGlobalSearch';
import type { SearchResult, SearchResults } from '@/services/search.service';
import { formatCurrency } from '@/utils/currency';

function ResultRow({
  icon: Icon,
  title,
  badge,
  href,
  onSelect,
}: {
  icon: LucideIcon;
  title: string;
  badge?: React.ReactNode;
  href: string;
  onSelect: () => void;
}) {
  return (
    <Link
      to={href}
      onClick={onSelect}
      className="flex items-center gap-2.5 px-3 py-1.5 text-sm hover:bg-accent"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-foreground">{title}</span>
      {badge}
    </Link>
  );
}

function ResultGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-1">
      <span className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

/** One rendering branch per SearchResult kind, same "domain switch + link back to the real module" pattern as ReportDetailsPage's EntityPreviewBody. */
function GroupsList({ results, onSelect }: { results: SearchResults; onSelect: () => void }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  const groups: { label: string; rows: SearchResult[] }[] = [
    { label: t('search.groups.users'), rows: results.users },
    { label: t('search.groups.dealers'), rows: results.dealers },
    { label: t('search.groups.showrooms'), rows: results.showrooms },
    { label: t('search.groups.vehicles'), rows: results.vehicles },
    { label: t('search.groups.carRequests'), rows: results.carRequests },
    { label: t('search.groups.appointments'), rows: results.appointments },
    { label: t('search.groups.payments'), rows: results.payments },
  ].filter((group) => group.rows.length > 0);

  if (groups.length === 0) {
    return (
      <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t('search.noResults')}</p>
    );
  }

  return (
    <>
      {groups.map((group) => (
        <ResultGroup key={group.label} label={group.label}>
          {group.rows.map((row) => {
            switch (row.kind) {
              case 'USER':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Users}
                    title={row.fullName || row.email || row.id}
                    badge={<RoleBadge role={row.role} />}
                    href={`/users/${row.id}`}
                    onSelect={onSelect}
                  />
                );
              case 'DEALER':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Building2}
                    title={row.businessName}
                    badge={<DealerVerificationBadge status={row.verificationStatus} />}
                    href={`/dealers/${row.id}`}
                    onSelect={onSelect}
                  />
                );
              case 'SHOWROOM':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Store}
                    title={row.name}
                    badge={<ShowroomStatusBadge status={row.status} />}
                    href={`/dealers/${row.dealerId}`}
                    onSelect={onSelect}
                  />
                );
              case 'VEHICLE':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Car}
                    title={row.title}
                    badge={<ListingStatusBadge status={row.status} />}
                    href={`/vehicles/${row.id}`}
                    onSelect={onSelect}
                  />
                );
              case 'CAR_REQUEST':
                return (
                  <ResultRow
                    key={row.id}
                    icon={ClipboardList}
                    title={row.description || t('search.untitledCarRequest')}
                    badge={<CarRequestStatusBadge status={row.status} />}
                    href={`/car-requests/${row.id}`}
                    onSelect={onSelect}
                  />
                );
              case 'APPOINTMENT':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Calendar}
                    title={new Date(row.scheduledFor).toLocaleString()}
                    badge={<AppointmentStatusBadge status={row.status} />}
                    href={`/appointments/${row.id}`}
                    onSelect={onSelect}
                  />
                );
              case 'PAYMENT':
                return (
                  <ResultRow
                    key={row.id}
                    icon={Wallet}
                    title={formatCurrency(row.amount, row.currency, locale)}
                    badge={<PaymentStatusBadge status={row.status} />}
                    href={`/payments/${row.id}`}
                    onSelect={onSelect}
                  />
                );
            }
          })}
        </ResultGroup>
      ))}
    </>
  );
}

export function GlobalSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();
  const searchQuery = useGlobalSearch(query);

  function close() {
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div className="relative w-72" onMouseLeave={() => setOpen(false)}>
      <Search
        className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        className="h-8 w-full rounded-md border border-border bg-background pe-3 ps-8 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      />

      {open && trimmed.length >= 2 && (
        <div
          role="listbox"
          className="absolute start-0 top-full z-20 mt-1 max-h-96 w-full overflow-y-auto rounded-md border border-border bg-popover py-1 shadow-lg"
        >
          {searchQuery.isPending ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              {t('common.loading')}
            </p>
          ) : searchQuery.isError ? (
            <p className="px-3 py-4 text-center text-sm text-destructive">{t('search.error')}</p>
          ) : searchQuery.data ? (
            <GroupsList results={searchQuery.data} onSelect={close} />
          ) : null}
        </div>
      )}
    </div>
  );
}
