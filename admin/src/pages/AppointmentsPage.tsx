import { AlertTriangle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AppointmentMonthCalendar } from '@/components/appointments/appointment-month-calendar';
import { AppointmentStatusBadge } from '@/components/appointments/appointment-status-badge';
import { AppointmentTypeBadge } from '@/components/appointments/appointment-type-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAppointmentCalendar } from '@/features/appointments/useAppointmentCalendar';
import { useAppointments } from '@/features/appointments/useAppointments';
import { useAppointmentStatistics } from '@/features/appointments/useAppointmentStatistics';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  AppointmentListRow,
  AppointmentListSortKey,
  AppointmentListStatusFilter,
  AppointmentListTypeFilter,
} from '@/services/appointments.service';
import type { AppointmentStatusEnum, AppointmentTypeEnum } from '@/types/database.types';
import { cn } from '@/utils/cn';

type ViewMode = 'list' | 'calendar';

const PAGE_SIZE = 25;
const STATUSES: AppointmentStatusEnum[] = [
  'PENDING',
  'CONFIRMED',
  'RESCHEDULED',
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
  'NO_SHOW',
];
const TYPES: AppointmentTypeEnum[] = [
  'SHOWROOM_VISIT',
  'TEST_DRIVE',
  'INSPECTION',
  'CONSULTATION',
  'OTHER',
];

export function AppointmentsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Dashboard's "Scheduling Conflicts" widget links here with ?conflicts=1.
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AppointmentListStatusFilter>(
    searchParams.get('status') &&
      STATUSES.includes(searchParams.get('status') as AppointmentStatusEnum)
      ? (searchParams.get('status') as AppointmentStatusEnum)
      : 'all',
  );
  const [type, setType] = useState<AppointmentListTypeFilter>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [conflictsOnly, setConflictsOnly] = useState(searchParams.get('conflicts') === '1');
  const [sort, setSort] = useState<AppointmentListSortKey>('soonest');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<ViewMode>('list');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  const statsQuery = useAppointmentStatistics();
  const appointmentsQuery = useAppointments({
    search: debouncedSearch,
    status,
    type,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : null,
    dateTo: dateTo ? new Date(dateTo).toISOString() : null,
    conflictsOnly,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  const monthStartIso = useMemo(
    () => new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).toISOString(),
    [calendarMonth],
  );
  const monthEndIso = useMemo(
    () => new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1).toISOString(),
    [calendarMonth],
  );
  const calendarQuery = useAppointmentCalendar(monthStartIso, monthEndIso);

  function handleDayClick(day: string) {
    setSelectedDate(day);
    setDateFrom(day);
    setDateTo(day);
    setPage(1);
    setView('list');
  }

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const columns: DataTableColumn<AppointmentListRow>[] = [
    {
      key: 'customer',
      header: t('appointments.table.customer'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-foreground">{row.customerName || '—'}</span>
          {row.customerEmail && (
            <span className="text-xs text-muted-foreground">{row.customerEmail}</span>
          )}
        </div>
      ),
    },
    {
      key: 'showroom',
      header: t('appointments.table.showroom'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-foreground">{row.showroomName || '—'}</span>
          {row.dealerName && (
            <span className="text-xs text-muted-foreground">{row.dealerName}</span>
          )}
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: t('appointments.table.vehicle'),
      render: (row) => row.carTitle || t('appointments.table.noVehicle'),
    },
    {
      key: 'type',
      header: t('appointments.table.type'),
      render: (row) => <AppointmentTypeBadge type={row.appointment.appointment_type} />,
    },
    {
      key: 'scheduled_for',
      header: t('appointments.table.scheduledFor'),
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span>{new Date(row.appointment.scheduled_for).toLocaleString()}</span>
          {row.hasConflict && (
            <span title={t('appointments.table.conflictTooltip')}>
              <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden="true" />
              <span className="sr-only">{t('appointments.table.conflictTooltip')}</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: t('appointments.table.status'),
      render: (row) => <AppointmentStatusBadge status={row.appointment.status} />,
    },
    {
      key: 'actions',
      header: t('appointments.table.actions'),
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/appointments/${row.appointment.id}`)}
          >
            {t('appointments.actions.view')}
          </Button>
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('appointments.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('appointments.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {(
          [
            ['total', stats?.total],
            ['pending', stats?.pending],
            ['confirmed', stats?.confirmed],
            ['rescheduled', stats?.rescheduled],
            ['completed', stats?.completed],
            ['cancelled', stats?.cancelled],
            ['declined', stats?.declined],
            ['noShow', stats?.noShow],
            ['conflicts', stats?.conflicts],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`appointments.stats.${key}`)}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <p
                className={
                  key === 'conflicts' && (value ?? 0) > 0
                    ? 'text-lg font-semibold text-destructive'
                    : 'text-lg font-semibold text-foreground'
                }
              >
                {statsQuery.isPending ? '—' : (value ?? 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-2">
        <Button
          variant={view === 'list' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setView('list')}
        >
          {t('appointments.view.list')}
        </Button>
        <Button
          variant={view === 'calendar' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setView('calendar')}
        >
          {t('appointments.view.calendar')}
        </Button>
      </div>

      {view === 'calendar' && (
        <Card className="p-4">
          <AppointmentMonthCalendar
            month={calendarMonth}
            onMonthChange={setCalendarMonth}
            days={calendarQuery.data ?? []}
            isLoading={calendarQuery.isPending}
            selectedDate={selectedDate}
            onDayClick={handleDayClick}
          />
        </Card>
      )}

      <div className={cn('flex flex-wrap items-end gap-3', view === 'calendar' && 'hidden')}>
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('appointments.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('appointments.filters.status')}
            value={status}
            onChange={(event) =>
              resetToFirstPage(setStatus)(event.target.value as AppointmentListStatusFilter)
            }
            options={[
              { value: 'all', label: t('appointments.filters.allStatuses') },
              ...STATUSES.map((value) => ({ value, label: t(`appointmentStatuses.${value}`) })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('appointments.filters.type')}
            value={type}
            onChange={(event) =>
              resetToFirstPage(setType)(event.target.value as AppointmentListTypeFilter)
            }
            options={[
              { value: 'all', label: t('appointments.filters.allTypes') },
              ...TYPES.map((value) => ({ value, label: t(`appointmentTypes.${value}`) })),
            ]}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('appointments.filters.dateFrom')}
            value={dateFrom}
            onChange={(event) => resetToFirstPage(setDateFrom)(event.target.value)}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('appointments.filters.dateTo')}
            value={dateTo}
            onChange={(event) => resetToFirstPage(setDateTo)(event.target.value)}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('appointments.filters.sort')}
            value={sort}
            onChange={(event) =>
              resetToFirstPage(setSort)(event.target.value as AppointmentListSortKey)
            }
            options={[
              { value: 'soonest', label: t('appointments.sortOptions.soonest') },
              { value: 'latest', label: t('appointments.sortOptions.latest') },
              { value: 'newest', label: t('appointments.sortOptions.newest') },
              { value: 'oldest', label: t('appointments.sortOptions.oldest') },
            ]}
          />
        </div>
        <label className="flex h-10 items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={conflictsOnly}
            onChange={(event) => resetToFirstPage(setConflictsOnly)(event.target.checked)}
            className="h-4 w-4 rounded border-input accent-primary"
          />
          {t('appointments.filters.conflictsOnly')}
        </label>
      </div>

      {view === 'list' &&
        (appointmentsQuery.isError ? (
          <ErrorState
            error={appointmentsQuery.error}
            onRetry={() => void appointmentsQuery.refetch()}
          />
        ) : appointmentsQuery.data &&
          appointmentsQuery.data.rows.length === 0 &&
          !appointmentsQuery.isFetching ? (
          <EmptyState
            title={t('appointments.empty.title')}
            description={t('appointments.empty.description')}
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={appointmentsQuery.data?.rows ?? []}
              getRowId={(row) => row.appointment.id}
              onRowClick={(row) => navigate(`/appointments/${row.appointment.id}`)}
              isLoading={appointmentsQuery.isPending}
            />
            <PaginationBar
              page={page}
              pageSize={PAGE_SIZE}
              totalCount={appointmentsQuery.data?.totalCount ?? 0}
              onPageChange={setPage}
            />
          </>
        ))}
    </div>
  );
}
