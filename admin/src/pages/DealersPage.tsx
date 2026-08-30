import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { DealerVerificationBadge } from '@/components/dealers/dealer-verification-badge';
import { ShowroomStatusBadge } from '@/components/dealers/showroom-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import {
  DataTable,
  type DataTableColumn,
  type DataTableSort,
  PaginationBar,
} from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useDealerStatistics } from '@/features/dealers/useDealerStatistics';
import { useDealerVerificationMutations } from '@/features/dealers/useDealerVerificationMutations';
import { useDealers } from '@/features/dealers/useDealers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  DealerListRow,
  DealerListSortKey,
  DealerListVerificationFilter,
} from '@/services/dealers.service';
import type { DealerVerificationStatusEnum } from '@/types/database.types';
import { toast } from '@/stores/toastStore';

const PAGE_SIZE = 25;
const VALID_VERIFICATION_STATUSES: DealerVerificationStatusEnum[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
];

function toDataTableSort(sortKey: DealerListSortKey): DataTableSort | undefined {
  if (sortKey === 'newest' || sortKey === 'oldest') {
    return { column: 'created_at', direction: sortKey === 'newest' ? 'desc' : 'asc' };
  }
  if (sortKey === 'name_asc' || sortKey === 'name_desc') {
    return { column: 'business_name', direction: sortKey === 'name_asc' ? 'asc' : 'desc' };
  }
  return undefined;
}

export function DealersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Dashboard's "Review Dealers" quick action links here with ?verificationStatus=PENDING.
  const initialVerificationStatus = searchParams.get('verificationStatus');
  const [search, setSearch] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<DealerListVerificationFilter>(
    initialVerificationStatus &&
      VALID_VERIFICATION_STATUSES.includes(
        initialVerificationStatus as DealerVerificationStatusEnum,
      )
      ? (initialVerificationStatus as DealerVerificationStatusEnum)
      : 'all',
  );
  const [sort, setSort] = useState<DealerListSortKey>('newest');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 300);

  const statsQuery = useDealerStatistics();
  const dealersQuery = useDealers({
    search: debouncedSearch,
    verificationStatus,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  const { approve, reject, suspend, reactivate } = useDealerVerificationMutations();
  const [rejectTarget, setRejectTarget] = useState<DealerListRow | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<DealerListRow | null>(null);
  const [reactivateTarget, setReactivateTarget] = useState<DealerListRow | null>(null);
  const [reason, setReason] = useState('');

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  function handleSortChange(column: string) {
    if (column === 'created_at') setSort(sort === 'newest' ? 'oldest' : 'newest');
    if (column === 'business_name') setSort(sort === 'name_asc' ? 'name_desc' : 'name_asc');
  }

  function handleApprove(row: DealerListRow) {
    approve.mutate(row.dealer.id, {
      onSuccess: () => toast.success(t('dealers.approveSuccess')),
      onError: () => toast.error(t('dealers.mutationError')),
    });
  }

  function confirmReject() {
    if (!rejectTarget) return;
    reject.mutate(
      { dealerId: rejectTarget.dealer.id, reason },
      {
        onSuccess: () => {
          toast.success(t('dealers.rejectSuccess'));
          setRejectTarget(null);
          setReason('');
        },
        onError: () => toast.error(t('dealers.mutationError')),
      },
    );
  }

  function confirmSuspend() {
    if (!suspendTarget) return;
    suspend.mutate(
      { dealerId: suspendTarget.dealer.id, reason },
      {
        onSuccess: () => {
          toast.success(t('dealers.suspendSuccess'));
          setSuspendTarget(null);
          setReason('');
        },
        onError: () => toast.error(t('dealers.mutationError')),
      },
    );
  }

  function confirmReactivate() {
    if (!reactivateTarget) return;
    reactivate.mutate(reactivateTarget.dealer.id, {
      onSuccess: () => {
        toast.success(t('dealers.reactivateSuccess'));
        setReactivateTarget(null);
      },
      onError: () => toast.error(t('dealers.mutationError')),
    });
  }

  const columns: DataTableColumn<DealerListRow>[] = [
    {
      key: 'dealer',
      header: t('dealers.table.dealer'),
      sortable: true,
      render: (row) => <span className="font-medium">{row.dealer.business_name}</span>,
    },
    {
      key: 'owner',
      header: t('dealers.table.owner'),
      render: (row) => (
        <div className="flex flex-col">
          <span>{row.ownerName || '—'}</span>
          <span className="text-xs text-muted-foreground">{row.ownerEmail}</span>
        </div>
      ),
    },
    {
      key: 'showroom',
      header: t('dealers.table.showroom'),
      render: (row) =>
        row.primaryShowroomName ? (
          <div className="flex flex-col gap-1">
            <span>{row.primaryShowroomName}</span>
            {row.primaryShowroomStatus && (
              <ShowroomStatusBadge status={row.primaryShowroomStatus} />
            )}
          </div>
        ) : (
          '—'
        ),
    },
    {
      key: 'verification',
      header: t('dealers.table.verification'),
      render: (row) => <DealerVerificationBadge status={row.dealer.verification_status} />,
    },
    {
      key: 'created_at',
      header: t('dealers.table.created'),
      sortable: true,
      render: (row) => new Date(row.dealer.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: t('dealers.table.actions'),
      render: (row) => (
        <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => navigate(`/dealers/${row.dealer.id}`)}>
            {t('dealers.actions.view')}
          </Button>
          {(row.dealer.verification_status === 'PENDING' ||
            row.dealer.verification_status === 'REJECTED') && (
            <Button variant="outline" size="sm" onClick={() => handleApprove(row)}>
              {t('dealers.actions.approve')}
            </Button>
          )}
          {row.dealer.verification_status === 'PENDING' && (
            <Button variant="outline" size="sm" onClick={() => setRejectTarget(row)}>
              {t('dealers.actions.reject')}
            </Button>
          )}
          {row.dealer.verification_status === 'APPROVED' && (
            <Button variant="outline" size="sm" onClick={() => setSuspendTarget(row)}>
              {t('dealers.actions.suspend')}
            </Button>
          )}
          {row.dealer.verification_status === 'SUSPENDED' && (
            <Button variant="outline" size="sm" onClick={() => setReactivateTarget(row)}>
              {t('dealers.actions.reactivate')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('dealers.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('dealers.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(
          [
            ['total', stats?.total],
            ['approved', stats?.approved],
            ['pending', stats?.pending],
            ['rejected', stats?.rejected],
            ['suspended', stats?.suspended],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`dealers.stats.${key}`)}</CardTitle>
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
            placeholder={t('dealers.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-48">
          <Select
            label={t('dealers.filters.verificationStatus')}
            value={verificationStatus}
            onChange={(event) =>
              resetToFirstPage(setVerificationStatus)(
                event.target.value as DealerListVerificationFilter,
              )
            }
            options={[
              { value: 'all', label: t('dealers.filters.allStatuses') },
              { value: 'PENDING', label: t('dealerVerificationStatuses.PENDING') },
              { value: 'APPROVED', label: t('dealerVerificationStatuses.APPROVED') },
              { value: 'REJECTED', label: t('dealerVerificationStatuses.REJECTED') },
              { value: 'SUSPENDED', label: t('dealerVerificationStatuses.SUSPENDED') },
            ]}
          />
        </div>
      </div>

      {dealersQuery.isError ? (
        <ErrorState error={dealersQuery.error} onRetry={() => void dealersQuery.refetch()} />
      ) : dealersQuery.data && dealersQuery.data.rows.length === 0 && !dealersQuery.isFetching ? (
        <EmptyState title={t('dealers.empty.title')} description={t('dealers.empty.description')} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={dealersQuery.data?.rows ?? []}
            getRowId={(row) => row.dealer.id}
            onRowClick={(row) => navigate(`/dealers/${row.dealer.id}`)}
            sort={toDataTableSort(sort)}
            onSortChange={handleSortChange}
            isLoading={dealersQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={dealersQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={!!rejectTarget}
        onClose={() => {
          setRejectTarget(null);
          setReason('');
        }}
        onConfirm={confirmReject}
        title={t('dealers.reject.title', { name: rejectTarget?.dealer.business_name || '' })}
        description={t('dealers.reject.description')}
        confirmLabel={t('dealers.reject.confirm')}
        variant="destructive"
        loading={reject.isPending}
        reason={{
          value: reason,
          onChange: setReason,
          label: t('dealers.reject.reasonLabel'),
          required: true,
        }}
      />

      <ConfirmDialog
        open={!!suspendTarget}
        onClose={() => {
          setSuspendTarget(null);
          setReason('');
        }}
        onConfirm={confirmSuspend}
        title={t('dealers.suspend.title', { name: suspendTarget?.dealer.business_name || '' })}
        description={t('dealers.suspend.description')}
        confirmLabel={t('dealers.suspend.confirm')}
        variant="destructive"
        loading={suspend.isPending}
        reason={{
          value: reason,
          onChange: setReason,
          label: t('dealers.suspend.reasonLabel'),
          required: true,
        }}
      />

      <ConfirmDialog
        open={!!reactivateTarget}
        onClose={() => setReactivateTarget(null)}
        onConfirm={confirmReactivate}
        title={t('dealers.reactivate.title', {
          name: reactivateTarget?.dealer.business_name || '',
        })}
        description={t('dealers.reactivate.description')}
        confirmLabel={t('dealers.reactivate.confirm')}
        loading={reactivate.isPending}
      />
    </div>
  );
}
