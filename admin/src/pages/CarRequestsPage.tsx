import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { CarRequestStatusBadge } from '@/components/car-requests/car-request-status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { IraqGovernorate } from '@/constants/governorates';
import { useCarRequestStatistics } from '@/features/carRequests/useCarRequestStatistics';
import { useCarRequests } from '@/features/carRequests/useCarRequests';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { CarRequestListRow, CarRequestListStatusFilter } from '@/services/carRequests.service';

const PAGE_SIZE = 25;
const TABS: CarRequestListStatusFilter[] = [
  'all',
  'OPEN',
  'MATCHING',
  'RESPONSES_AVAILABLE',
  'CLOSED',
  'EXPIRED',
  'CANCELLED',
];

function formatPriceRange(row: CarRequestListRow): string {
  const { min_price, max_price, currency } = row.request;
  if (min_price == null && max_price == null) return '—';
  if (min_price != null && max_price != null)
    return `${min_price.toLocaleString()}–${max_price.toLocaleString()} ${currency}`;
  if (min_price != null) return `≥ ${min_price.toLocaleString()} ${currency}`;
  return `≤ ${max_price!.toLocaleString()} ${currency}`;
}

export function CarRequestsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CarRequestListStatusFilter>('all');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);
  const statsQuery = useCarRequestStatistics();
  const requestsQuery = useCarRequests({
    search: debouncedSearch,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const rows = requestsQuery.data?.rows ?? [];
  const columns: DataTableColumn<CarRequestListRow>[] = [
    {
      key: 'customer',
      header: t('carRequests.table.customer'),
      render: (row) => row.customerName || t('carRequests.table.unknownCustomer'),
    },
    {
      key: 'vehicle',
      header: t('carRequests.table.vehicle'),
      render: (row) => [row.brandName, row.modelName].filter(Boolean).join(' ') || '—',
    },
    {
      key: 'priceRange',
      header: t('carRequests.table.priceRange'),
      render: (row) => formatPriceRange(row),
    },
    {
      key: 'governorate',
      header: t('carRequests.table.governorate'),
      render: (row) =>
        row.request.governorate
          ? t(`governorates.${row.request.governorate as IraqGovernorate}`)
          : t('carRequests.table.nationwide'),
    },
    {
      key: 'responses',
      header: t('carRequests.table.responses'),
      render: (row) => row.request.response_count,
    },
    {
      key: 'status',
      header: t('carRequests.table.status'),
      render: (row) => <CarRequestStatusBadge status={row.request.status} />,
    },
    {
      key: 'created_at',
      header: t('carRequests.table.created'),
      render: (row) => new Date(row.request.created_at).toLocaleDateString(),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('carRequests.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('carRequests.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['total', stats?.total],
            ['open', stats?.open],
            ['responsesAvailable', stats?.responsesAvailable],
            ['closed', stats?.closed],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`carRequests.stats.${key}`)}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <p className="text-lg font-semibold text-foreground">
                {statsQuery.isPending ? '—' : (value ?? 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tabOption) => (
          <Button
            key={tabOption}
            variant={status === tabOption ? 'default' : 'outline'}
            size="sm"
            onClick={() => resetToFirstPage(setStatus)(tabOption)}
          >
            {tabOption === 'all' ? t('common.all') : t(`carRequestStatuses.${tabOption}`)}
          </Button>
        ))}
      </div>

      <div className="min-w-[16rem] max-w-sm">
        <Input
          placeholder={t('carRequests.searchPlaceholder')}
          value={search}
          onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
        />
      </div>

      {requestsQuery.isError ? (
        <ErrorState error={requestsQuery.error} onRetry={() => void requestsQuery.refetch()} />
      ) : requestsQuery.data &&
        requestsQuery.data.rows.length === 0 &&
        !requestsQuery.isFetching ? (
        <EmptyState
          title={t('carRequests.empty.title')}
          description={t('carRequests.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.request.id}
            onRowClick={(row) => navigate(`/car-requests/${row.request.id}`)}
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
