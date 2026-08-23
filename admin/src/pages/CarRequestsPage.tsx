import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { DataTable, type DataTableColumn, type DataTableSort, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { LanguageCode } from '@/constants/languages';
import { useCarRequests } from '@/features/car-requests/useCarRequests';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  CarRequest,
  CarRequestSortKey,
  CarRequestStatusFilter,
} from '@/services/car-requests.service';
import { formatCurrency } from '@/utils/currency';

const PAGE_SIZE = 25;

const STATUS_STYLES: Record<CarRequest['status'], string> = {
  OPEN: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
  MATCHING:
    'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
  RESPONSES_AVAILABLE:
    'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
  CLOSED: 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700',
  EXPIRED: 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700',
  CANCELLED: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
};

function toDataTableSort(sortKey: CarRequestSortKey): DataTableSort | undefined {
  if (sortKey === 'newest' || sortKey === 'oldest') {
    return { column: 'created_at', direction: sortKey === 'newest' ? 'desc' : 'asc' };
  }
  if (sortKey === 'responses_desc') {
    return { column: 'response_count', direction: 'desc' };
  }
  if (sortKey === 'expires_asc') {
    return { column: 'expires_at', direction: 'asc' };
  }
  return undefined;
}

function formatBudget(
  row: Pick<CarRequest, 'min_price' | 'max_price' | 'currency'>,
  language: LanguageCode,
): string {
  const currency = row.currency as Parameters<typeof formatCurrency>[1];
  if (row.min_price == null && row.max_price == null) return '—';
  if (row.min_price != null && row.max_price != null) {
    return `${formatCurrency(row.min_price, currency, language)} – ${formatCurrency(row.max_price, currency, language)}`;
  }
  const amount = row.min_price ?? row.max_price!;
  return formatCurrency(amount, currency, language);
}

export function CarRequestsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const language = i18n.language as LanguageCode;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CarRequestStatusFilter>('all');
  const [sort, setSort] = useState<CarRequestSortKey>('newest');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 300);

  const requestsQuery = useCarRequests({
    search: debouncedSearch,
    status,
    sort,
    page: page - 1,
    pageSize: PAGE_SIZE,
  });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  function handleSortChange(column: string) {
    if (column === 'created_at') setSort(sort === 'newest' ? 'oldest' : 'newest');
    if (column === 'response_count') setSort('responses_desc');
    if (column === 'expires_at') setSort('expires_asc');
  }

  const columns: DataTableColumn<CarRequest>[] = [
    {
      key: 'vehicle',
      header: t('carRequests.table.vehicle'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {row.brand_name || '—'} {row.model_name || ''}
          </span>
          {(row.min_year || row.max_year) && (
            <span className="text-xs text-muted-foreground">
              {row.min_year ?? ''}
              {row.min_year || row.max_year ? '–' : ''}
              {row.max_year ?? ''}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'customer',
      header: t('carRequests.table.customer'),
      render: (row) => row.customer_name || '—',
    },
    {
      key: 'budget',
      header: t('carRequests.table.budget'),
      render: (row) => formatBudget(row, language),
    },
    {
      key: 'governorate',
      header: t('carRequests.table.location'),
      render: (row) => (row.governorate ? t(`governorates.${row.governorate}`, row.governorate) : t('common.all')),
    },
    {
      key: 'status',
      header: t('carRequests.table.status'),
      render: (row) => (
        <span
          className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[row.status]}`}
        >
          {t(`carRequestStatuses.${row.status}`)}
        </span>
      ),
    },
    {
      key: 'response_count',
      header: t('carRequests.table.responses'),
      sortable: true,
      render: (row) => row.response_count,
    },
    {
      key: 'created_at',
      header: t('carRequests.table.created'),
      sortable: true,
      render: (row) => new Date(row.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('carRequests.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('carRequests.subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('carRequests.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-52">
          <Select
            label={t('carRequests.filters.status')}
            value={status}
            onChange={(event) =>
              resetToFirstPage(setStatus)(event.target.value as CarRequestStatusFilter)
            }
            options={[
              { value: 'all', label: t('carRequests.filters.allStatuses') },
              { value: 'OPEN', label: t('carRequestStatuses.OPEN') },
              { value: 'MATCHING', label: t('carRequestStatuses.MATCHING') },
              { value: 'RESPONSES_AVAILABLE', label: t('carRequestStatuses.RESPONSES_AVAILABLE') },
              { value: 'CLOSED', label: t('carRequestStatuses.CLOSED') },
              { value: 'EXPIRED', label: t('carRequestStatuses.EXPIRED') },
              { value: 'CANCELLED', label: t('carRequestStatuses.CANCELLED') },
            ]}
          />
        </div>
      </div>

      {requestsQuery.isError ? (
        <ErrorState error={requestsQuery.error} onRetry={() => void requestsQuery.refetch()} />
      ) : requestsQuery.data && requestsQuery.data.rows.length === 0 && !requestsQuery.isFetching ? (
        <EmptyState title={t('carRequests.empty.title')} description={t('carRequests.empty.description')} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={requestsQuery.data?.rows ?? []}
            getRowId={(row) => row.id}
            onRowClick={(row) => navigate(`/car-requests/${row.id}`)}
            sort={toDataTableSort(sort)}
            onSortChange={handleSortChange}
            isLoading={requestsQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={requestsQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export default CarRequestsPage;
