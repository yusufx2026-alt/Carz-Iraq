import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { SubscriptionStatusBadge } from '@/components/subscriptions/subscription-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useSubscriptionStatistics } from '@/features/subscriptions/useSubscriptionStatistics';
import { useSubscriptions } from '@/features/subscriptions/useSubscriptions';
import type {
  SubscriptionListRow,
  SubscriptionListStatusFilter,
} from '@/services/subscriptions.service';
import type { SubscriptionStatusEnum } from '@/types/database.types';

const PAGE_SIZE = 25;
const TABS: SubscriptionListStatusFilter[] = [
  'all',
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'SUSPENDED',
  'CANCELED',
  'EXPIRED',
];
const VALID_SUBSCRIPTION_STATUSES: SubscriptionStatusEnum[] = [
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'SUSPENDED',
  'CANCELED',
  'EXPIRED',
];

export function SubscriptionsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Dashboard's "Active Subscriptions" stat links here with ?status=ACTIVE.
  const initialStatus = searchParams.get('status');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SubscriptionListStatusFilter>(
    initialStatus && VALID_SUBSCRIPTION_STATUSES.includes(initialStatus as SubscriptionStatusEnum)
      ? (initialStatus as SubscriptionStatusEnum)
      : 'all',
  );
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);
  const statsQuery = useSubscriptionStatistics();
  const subscriptionsQuery = useSubscriptions({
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

  const rows = subscriptionsQuery.data?.rows ?? [];
  const columns: DataTableColumn<SubscriptionListRow>[] = [
    {
      key: 'showroom',
      header: t('subscriptions.table.showroom'),
      render: (row) => row.showroomName || t('subscriptions.table.unknownShowroom'),
    },
    {
      key: 'dealer',
      header: t('subscriptions.table.dealer'),
      render: (row) => row.dealerName || '—',
    },
    {
      key: 'plan',
      header: t('subscriptions.table.plan'),
      render: (row) => row.planName || '—',
    },
    {
      key: 'status',
      header: t('subscriptions.table.status'),
      render: (row) => <SubscriptionStatusBadge status={row.subscription.status} />,
    },
    {
      key: 'periodEnd',
      header: t('subscriptions.table.periodEnd'),
      render: (row) =>
        row.subscription.current_period_end
          ? new Date(row.subscription.current_period_end).toLocaleDateString()
          : '—',
    },
    {
      key: 'created_at',
      header: t('subscriptions.table.created'),
      render: (row) => new Date(row.subscription.created_at).toLocaleDateString(),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('subscriptions.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subscriptions.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['total', stats?.total],
            ['active', stats?.active],
            ['trialing', stats?.trialing],
            ['suspended', stats?.suspended],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`subscriptions.stats.${key}`)}</CardTitle>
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
            {tabOption === 'all' ? t('common.all') : t(`subscriptionStatuses.${tabOption}`)}
          </Button>
        ))}
      </div>

      <div className="min-w-[16rem] max-w-sm">
        <Input
          placeholder={t('subscriptions.searchPlaceholder')}
          value={search}
          onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
        />
      </div>

      {subscriptionsQuery.isError ? (
        <ErrorState
          error={subscriptionsQuery.error}
          onRetry={() => void subscriptionsQuery.refetch()}
        />
      ) : subscriptionsQuery.data &&
        subscriptionsQuery.data.rows.length === 0 &&
        !subscriptionsQuery.isFetching ? (
        <EmptyState
          title={t('subscriptions.empty.title')}
          description={t('subscriptions.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.subscription.id}
            onRowClick={(row) => navigate(`/subscriptions/${row.subscription.id}`)}
            isLoading={subscriptionsQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={subscriptionsQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
