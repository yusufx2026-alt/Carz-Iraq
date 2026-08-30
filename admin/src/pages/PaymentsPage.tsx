import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { PaymentStatusBadge } from '@/components/payments/payment-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ColumnVisibilityMenu,
  DataTable,
  type DataTableColumn,
  PaginationBar,
} from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { usePaymentStatistics } from '@/features/payments/usePaymentStatistics';
import { usePayments } from '@/features/payments/usePayments';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { PaymentListRow, PaymentListStatusFilter } from '@/services/payments.service';
import type { PaymentStatusEnum } from '@/types/database.types';
import { formatCurrency } from '@/utils/currency';

const PAGE_SIZE = 25;
const TABS: PaymentListStatusFilter[] = ['all', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'];
const VALID_PAYMENT_STATUSES: PaymentStatusEnum[] = ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'];

export function PaymentsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  // Dashboard's "View Payments" quick action links here with ?status=PENDING.
  const initialStatus = searchParams.get('status');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PaymentListStatusFilter>(
    initialStatus && VALID_PAYMENT_STATUSES.includes(initialStatus as PaymentStatusEnum)
      ? (initialStatus as PaymentStatusEnum)
      : 'all',
  );
  const [page, setPage] = useState(1);
  const [hiddenColumnKeys, setHiddenColumnKeys] = useState<Set<string>>(new Set());

  const debouncedSearch = useDebouncedValue(search, 300);
  const statsQuery = usePaymentStatistics();
  const paymentsQuery = usePayments({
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

  const rows = paymentsQuery.data?.rows ?? [];
  const columns: DataTableColumn<PaymentListRow>[] = [
    {
      key: 'showroom',
      header: t('payments.table.showroom'),
      render: (row) => row.showroomName || t('payments.table.unknownShowroom'),
    },
    { key: 'dealer', header: t('payments.table.dealer'), render: (row) => row.dealerName || '—' },
    {
      key: 'amount',
      header: t('payments.table.amount'),
      render: (row) => formatCurrency(row.payment.amount, row.payment.currency, locale),
    },
    {
      key: 'method',
      header: t('payments.table.method'),
      render: (row) => t(`paymentMethods.${row.payment.method}`),
    },
    {
      key: 'reference',
      header: t('payments.table.reference'),
      render: (row) => row.payment.external_reference || '—',
    },
    {
      key: 'status',
      header: t('payments.table.status'),
      render: (row) => <PaymentStatusBadge status={row.payment.status} />,
    },
    {
      key: 'created_at',
      header: t('payments.table.created'),
      render: (row) => new Date(row.payment.created_at).toLocaleDateString(),
    },
  ];
  const visibleColumns = columns.filter((column) => !hiddenColumnKeys.has(column.key));

  // Payments is the widest table in the app (Prompt 33 Phase M) -- always
  // keep at least one column visible rather than letting the toggle empty
  // the table entirely.
  function handleToggleColumn(key: string) {
    setHiddenColumnKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else if (columns.length - (next.size + 1) >= 1) {
        next.add(key);
      }
      return next;
    });
  }

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('payments.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('payments.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['total', stats?.total],
            ['succeeded', stats?.succeeded],
            ['pending', stats?.pending],
            ['refunded', stats?.refunded],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`payments.stats.${key}`)}</CardTitle>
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
            {tabOption === 'all' ? t('common.all') : t(`paymentStatuses.${tabOption}`)}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] max-w-sm flex-1">
          <Input
            placeholder={t('payments.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <ColumnVisibilityMenu
          columns={columns}
          hiddenKeys={hiddenColumnKeys}
          onToggle={handleToggleColumn}
          label={t('common.columns')}
        />
      </div>

      {paymentsQuery.isError ? (
        <ErrorState error={paymentsQuery.error} onRetry={() => void paymentsQuery.refetch()} />
      ) : paymentsQuery.data &&
        paymentsQuery.data.rows.length === 0 &&
        !paymentsQuery.isFetching ? (
        <EmptyState
          title={t('payments.empty.title')}
          description={t('payments.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={visibleColumns}
            rows={rows}
            getRowId={(row) => row.payment.id}
            onRowClick={(row) => navigate(`/payments/${row.payment.id}`)}
            isLoading={paymentsQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={paymentsQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
