import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { PaymentStatusBadge } from '@/components/payments/payment-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { usePayments } from '@/features/payments/usePayments';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { PaymentListRow, PaymentListStatusFilter } from '@/services/payments.service';
import { formatCurrency } from '@/utils/currency';
import { formatInvoiceNumber } from '@/utils/invoiceNumber';

const PAGE_SIZE = 25;
const TABS: PaymentListStatusFilter[] = ['all', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'];

export function InvoicesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PaymentListStatusFilter>('all');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);
  const invoicesQuery = usePayments({ search: debouncedSearch, status, page, pageSize: PAGE_SIZE });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const rows = invoicesQuery.data?.rows ?? [];
  const columns: DataTableColumn<PaymentListRow>[] = [
    {
      key: 'invoiceNumber',
      header: t('invoices.table.invoiceNumber'),
      render: (row) => (
        <span className="font-mono text-xs">{formatInvoiceNumber(row.payment.id)}</span>
      ),
    },
    {
      key: 'showroom',
      header: t('invoices.table.showroom'),
      render: (row) => row.showroomName || t('payments.table.unknownShowroom'),
    },
    { key: 'dealer', header: t('invoices.table.dealer'), render: (row) => row.dealerName || '—' },
    { key: 'plan', header: t('invoices.table.plan'), render: (row) => row.planName || '—' },
    {
      key: 'amount',
      header: t('invoices.table.amount'),
      render: (row) => formatCurrency(row.payment.amount, row.payment.currency, locale),
    },
    {
      key: 'status',
      header: t('invoices.table.status'),
      render: (row) => <PaymentStatusBadge status={row.payment.status} />,
    },
    {
      key: 'created_at',
      header: t('invoices.table.date'),
      render: (row) => new Date(row.payment.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('invoices.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('invoices.subtitle')}</p>
      </div>

      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">
          {t('invoices.note')}
        </CardContent>
      </Card>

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

      <div className="min-w-[16rem] max-w-sm">
        <Input
          placeholder={t('payments.searchPlaceholder')}
          value={search}
          onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
        />
      </div>

      {invoicesQuery.isError ? (
        <ErrorState error={invoicesQuery.error} onRetry={() => void invoicesQuery.refetch()} />
      ) : invoicesQuery.data &&
        invoicesQuery.data.rows.length === 0 &&
        !invoicesQuery.isFetching ? (
        <EmptyState
          title={t('invoices.empty.title')}
          description={t('invoices.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.payment.id}
            onRowClick={(row) => navigate(`/payments/${row.payment.id}`)}
            isLoading={invoicesQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={invoicesQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
