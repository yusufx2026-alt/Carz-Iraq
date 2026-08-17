import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { ReportPriorityBadge } from '@/components/reports/report-priority-badge';
import { ReportStatusBadge } from '@/components/reports/report-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { REASONS_BY_TARGET_TYPE } from '@/constants/reportReasons';
import { useAssignableAdmins } from '@/features/reports/useAssignableAdmins';
import { useReportStatistics } from '@/features/reports/useReportStatistics';
import { useReports } from '@/features/reports/useReports';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  ReportListAssignedFilter,
  ReportListPriorityFilter,
  ReportListReasonFilter,
  ReportListRow,
  ReportListSortKey,
  ReportListStatusFilter,
  ReportListTargetTypeFilter,
} from '@/services/reports.service';
import type {
  ReportPriorityEnum,
  ReportStatusEnum,
  ReportTargetTypeEnum,
} from '@/types/database.types';
import { formatReportId } from '@/utils/reportId';

const PAGE_SIZE = 25;
const STATUSES: ReportStatusEnum[] = [
  'OPEN',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'ESCALATED',
  'RESOLVED',
  'REJECTED',
];
const PRIORITIES: ReportPriorityEnum[] = ['CRITICAL', 'HIGH', 'NORMAL', 'LOW'];
const TARGET_TYPES: ReportTargetTypeEnum[] = [
  'VEHICLE',
  'DEALER',
  'SHOWROOM',
  'USER',
  'MESSAGE',
  'APPOINTMENT',
  'REVIEW',
  'OTHER',
];

export function ReportsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Dashboard's Reports widgets link here with ?status=OPEN, ?priority=HIGH|CRITICAL,
  // or ?assigned=none (§21, §42).
  const initialStatus = searchParams.get('status');
  const initialPriority = searchParams.get('priority');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReportListStatusFilter>(
    initialStatus && STATUSES.includes(initialStatus as ReportStatusEnum)
      ? (initialStatus as ReportStatusEnum)
      : 'all',
  );
  const [priority, setPriority] = useState<ReportListPriorityFilter>(
    initialPriority && PRIORITIES.includes(initialPriority as ReportPriorityEnum)
      ? (initialPriority as ReportPriorityEnum)
      : 'all',
  );
  const [targetType, setTargetType] = useState<ReportListTargetTypeFilter>('all');
  const [reason, setReason] = useState<ReportListReasonFilter>('all');
  const [assigned, setAssigned] = useState<ReportListAssignedFilter>(
    searchParams.get('assigned') === 'none' ? 'unassigned' : 'all',
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState<ReportListSortKey>('queue');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);

  const statsQuery = useReportStatistics();
  const adminsQuery = useAssignableAdmins();
  const reportsQuery = useReports({
    search: debouncedSearch,
    status,
    priority,
    targetType,
    reason,
    assigned,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : null,
    dateTo: dateTo ? new Date(dateTo).toISOString() : null,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const reasonOptions =
    targetType === 'all'
      ? Object.values(REASONS_BY_TARGET_TYPE).flat()
      : REASONS_BY_TARGET_TYPE[targetType];
  const uniqueReasonOptions = [...new Set(reasonOptions)];

  const columns: DataTableColumn<ReportListRow>[] = [
    {
      key: 'id',
      header: t('reports.table.id'),
      render: (row) => (
        <span className="font-mono text-xs text-foreground">{formatReportId(row.report.id)}</span>
      ),
    },
    {
      key: 'target',
      header: t('reports.table.target'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">
            {t(`reportTargetTypes.${row.report.target_type}`)}
          </span>
          {row.targetLabel && <span className="text-foreground">{row.targetLabel}</span>}
        </div>
      ),
    },
    {
      key: 'reason',
      header: t('reports.table.reason'),
      render: (row) => t(`reportReasons.${row.report.reason}`),
    },
    {
      key: 'reporter',
      header: t('reports.table.reporter'),
      render: (row) => row.reporterName || '—',
    },
    {
      key: 'priority',
      header: t('reports.table.priority'),
      render: (row) => <ReportPriorityBadge priority={row.report.priority} />,
    },
    {
      key: 'status',
      header: t('reports.table.status'),
      render: (row) => <ReportStatusBadge status={row.report.status} />,
    },
    {
      key: 'assignedTo',
      header: t('reports.table.assignedTo'),
      render: (row) => row.assignedToName || t('reports.unassigned'),
    },
    {
      key: 'created_at',
      header: t('reports.table.created'),
      render: (row) => new Date(row.report.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: t('reports.table.actions'),
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => navigate(`/reports/${row.report.id}`)}>
            {t('reports.actions.view')}
          </Button>
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('reports.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('reports.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {(
          [
            ['total', stats?.total],
            ['open', stats?.open],
            ['underReview', stats?.underReview],
            ['investigating', stats?.investigating],
            ['escalated', stats?.escalated],
            ['resolved', stats?.resolved],
            ['rejected', stats?.rejected],
            ['highPriority', stats?.highPriority],
            ['critical', stats?.critical],
            ['unassigned', stats?.unassigned],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`reports.stats.${key}`)}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <p className="text-lg font-semibold text-foreground">
                {statsQuery.isPending ? '—' : (value ?? 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('reports.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('reports.filters.status')}
            value={status}
            onChange={(event) =>
              resetToFirstPage(setStatus)(event.target.value as ReportListStatusFilter)
            }
            options={[
              { value: 'all', label: t('reports.filters.allStatuses') },
              ...STATUSES.map((value) => ({ value, label: t(`reportStatuses.${value}`) })),
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            label={t('reports.filters.priority')}
            value={priority}
            onChange={(event) =>
              resetToFirstPage(setPriority)(event.target.value as ReportListPriorityFilter)
            }
            options={[
              { value: 'all', label: t('reports.filters.allPriorities') },
              ...PRIORITIES.map((value) => ({ value, label: t(`reportPriorities.${value}`) })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('reports.filters.targetType')}
            value={targetType}
            onChange={(event) => {
              resetToFirstPage(setTargetType)(event.target.value as ReportListTargetTypeFilter);
              setReason('all');
            }}
            options={[
              { value: 'all', label: t('reports.filters.allTargetTypes') },
              ...TARGET_TYPES.map((value) => ({ value, label: t(`reportTargetTypes.${value}`) })),
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('reports.filters.reason')}
            value={reason}
            onChange={(event) =>
              resetToFirstPage(setReason)(event.target.value as ReportListReasonFilter)
            }
            options={[
              { value: 'all', label: t('reports.filters.allReasons') },
              ...uniqueReasonOptions.map((value) => ({
                value,
                label: t(`reportReasons.${value}`),
              })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('reports.filters.assigned')}
            value={assigned}
            onChange={(event) =>
              resetToFirstPage(setAssigned)(event.target.value as ReportListAssignedFilter)
            }
            options={[
              { value: 'all', label: t('reports.filters.allAssignments') },
              { value: 'unassigned', label: t('reports.filters.unassigned') },
              ...(adminsQuery.data ?? []).map((admin) => ({
                value: admin.id,
                label: admin.full_name || admin.email || admin.id,
              })),
            ]}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('reports.filters.dateFrom')}
            value={dateFrom}
            onChange={(event) => resetToFirstPage(setDateFrom)(event.target.value)}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('reports.filters.dateTo')}
            value={dateTo}
            onChange={(event) => resetToFirstPage(setDateTo)(event.target.value)}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('reports.filters.sort')}
            value={sort}
            onChange={(event) => resetToFirstPage(setSort)(event.target.value as ReportListSortKey)}
            options={[
              { value: 'queue', label: t('reports.sortOptions.queue') },
              { value: 'newest', label: t('reports.sortOptions.newest') },
              { value: 'oldest', label: t('reports.sortOptions.oldest') },
            ]}
          />
        </div>
      </div>

      {reportsQuery.isError ? (
        <ErrorState error={reportsQuery.error} onRetry={() => void reportsQuery.refetch()} />
      ) : reportsQuery.data && reportsQuery.data.rows.length === 0 && !reportsQuery.isFetching ? (
        <EmptyState title={t('reports.empty.title')} description={t('reports.empty.description')} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={reportsQuery.data?.rows ?? []}
            getRowId={(row) => row.report.id}
            onRowClick={(row) => navigate(`/reports/${row.report.id}`)}
            isLoading={reportsQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={reportsQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
