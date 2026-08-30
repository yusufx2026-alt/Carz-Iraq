import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { ListingStatusBadge } from '@/components/vehicles/listing-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { LanguageCode } from '@/constants/languages';
import { BODY_TYPES, FUEL_TYPES, TRANSMISSION_TYPES } from '@/constants/vehicleEnums';
import { useActiveBrands } from '@/features/vehicles/useActiveBrands';
import { useVehicleModerationMutations } from '@/features/vehicles/useVehicleModerationMutations';
import { useVehicleStatistics } from '@/features/vehicles/useVehicleStatistics';
import { useVehicles } from '@/features/vehicles/useVehicles';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  VehicleListRow,
  VehicleListSortKey,
  VehicleListStatusFilter,
} from '@/services/vehicles.service';
import { toast } from '@/stores/toastStore';
import type {
  BodyTypeEnum,
  FuelTypeEnum,
  ListingStatusEnum,
  TransmissionTypeEnum,
} from '@/types/database.types';
import { formatCurrency } from '@/utils/currency';

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
const VALID_STATUSES: readonly ListingStatusEnum[] = [
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'PUBLISHED',
  'RESERVED',
  'SOLD',
  'SUSPENDED',
  'ARCHIVED',
];

function toNumberOrNull(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function VehiclesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const language = i18n.language as LanguageCode;

  // Dashboard's "Pending Vehicle Reviews" stat links here with ?status=PENDING_REVIEW (Prompt 19 §42).
  const initialStatus = searchParams.get('status');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<VehicleListStatusFilter>(
    initialStatus && VALID_STATUSES.includes(initialStatus as ListingStatusEnum)
      ? (initialStatus as ListingStatusEnum)
      : 'all',
  );
  const [brandId, setBrandId] = useState<string | 'all'>('all');
  const [bodyType, setBodyType] = useState<BodyTypeEnum | 'all'>('all');
  const [fuelType, setFuelType] = useState<FuelTypeEnum | 'all'>('all');
  const [transmission, setTransmission] = useState<TransmissionTypeEnum | 'all'>('all');
  const [priceMinInput, setPriceMinInput] = useState('');
  const [priceMaxInput, setPriceMaxInput] = useState('');
  const [yearMinInput, setYearMinInput] = useState('');
  const [yearMaxInput, setYearMaxInput] = useState('');
  const [sort, setSort] = useState<VehicleListSortKey>('newest');
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);
  const debouncedPriceMin = useDebouncedValue(priceMinInput, 300);
  const debouncedPriceMax = useDebouncedValue(priceMaxInput, 300);
  const debouncedYearMin = useDebouncedValue(yearMinInput, 300);
  const debouncedYearMax = useDebouncedValue(yearMaxInput, 300);

  const statsQuery = useVehicleStatistics();
  const brandsQuery = useActiveBrands();
  const vehiclesQuery = useVehicles({
    search: debouncedSearch,
    status,
    brandId,
    bodyType,
    fuelType,
    transmission,
    priceMin: toNumberOrNull(debouncedPriceMin),
    priceMax: toNumberOrNull(debouncedPriceMax),
    yearMin: toNumberOrNull(debouncedYearMin),
    yearMax: toNumberOrNull(debouncedYearMax),
    sort,
    page,
    pageSize,
  });

  const { approve, reject, suspend, restore, bulkApprove, bulkReject } =
    useVehicleModerationMutations();
  const [rejectTarget, setRejectTarget] = useState<VehicleListRow | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<VehicleListRow | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<VehicleListRow | null>(null);
  const [reason, setReason] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
      setSelectedIds(new Set());
    };
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    setSelectedIds(new Set());
  }

  function handleApprove(row: VehicleListRow) {
    approve.mutate(row.car.id, {
      onSuccess: () => toast.success(t('vehicles.approveSuccess')),
      onError: () => toast.error(t('vehicles.mutationError')),
    });
  }

  function confirmReject() {
    if (!rejectTarget) return;
    reject.mutate(
      { carId: rejectTarget.car.id, reason },
      {
        onSuccess: () => {
          toast.success(t('vehicles.rejectSuccess'));
          setRejectTarget(null);
          setReason('');
        },
        onError: () => toast.error(t('vehicles.mutationError')),
      },
    );
  }

  function confirmSuspend() {
    if (!suspendTarget) return;
    suspend.mutate(
      { carId: suspendTarget.car.id, reason },
      {
        onSuccess: () => {
          toast.success(t('vehicles.suspendSuccess'));
          setSuspendTarget(null);
          setReason('');
        },
        onError: () => toast.error(t('vehicles.mutationError')),
      },
    );
  }

  function confirmRestore() {
    if (!restoreTarget) return;
    restore.mutate(restoreTarget.car.id, {
      onSuccess: () => {
        toast.success(t('vehicles.restoreSuccess'));
        setRestoreTarget(null);
      },
      onError: () => toast.error(t('vehicles.mutationError')),
    });
  }

  function handleBulkApprove() {
    bulkApprove.mutate(Array.from(selectedIds), {
      onSuccess: () => {
        toast.success(t('vehicles.bulk.approveSuccess'));
        setSelectedIds(new Set());
      },
      onError: () => toast.error(t('vehicles.mutationError')),
    });
  }

  function confirmBulkReject() {
    bulkReject.mutate(
      { carIds: Array.from(selectedIds), reason },
      {
        onSuccess: () => {
          toast.success(t('vehicles.bulk.rejectSuccess'));
          setBulkRejectOpen(false);
          setSelectedIds(new Set());
          setReason('');
        },
        onError: () => toast.error(t('vehicles.mutationError')),
      },
    );
  }

  const columns: DataTableColumn<VehicleListRow>[] = [
    {
      key: 'vehicle',
      header: t('vehicles.table.vehicle'),
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.coverImageUrl ? (
            <img
              src={row.coverImageUrl}
              alt=""
              className="h-10 w-14 shrink-0 rounded object-cover"
            />
          ) : (
            <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-secondary text-[10px] text-muted-foreground">
              {t('vehicles.noImage')}
            </div>
          )}
          <div className="flex flex-col">
            <span className="font-medium text-foreground">{row.car.title}</span>
            <span className="text-xs text-muted-foreground">
              {[row.brandName, row.modelName].filter(Boolean).join(' ')}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'dealer',
      header: t('vehicles.table.dealer'),
      render: (row) => row.dealerName || '—',
    },
    {
      key: 'showroom',
      header: t('vehicles.table.showroom'),
      render: (row) => row.showroomName || '—',
    },
    {
      key: 'price',
      header: t('vehicles.table.price'),
      render: (row) => formatCurrency(row.car.price_amount, row.car.price_currency, language),
    },
    {
      key: 'year',
      header: t('vehicles.table.year'),
      render: (row) => row.car.year,
    },
    {
      key: 'status',
      header: t('vehicles.table.status'),
      render: (row) => <ListingStatusBadge status={row.car.status} />,
    },
    {
      key: 'created_at',
      header: t('vehicles.table.created'),
      render: (row) => new Date(row.car.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: t('vehicles.table.actions'),
      render: (row) => (
        <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => navigate(`/vehicles/${row.car.id}`)}>
            {t('vehicles.actions.view')}
          </Button>
          {row.car.status === 'PENDING_REVIEW' && (
            <>
              <Button variant="outline" size="sm" onClick={() => handleApprove(row)}>
                {t('vehicles.actions.approve')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setRejectTarget(row)}>
                {t('vehicles.actions.reject')}
              </Button>
            </>
          )}
          {(row.car.status === 'PUBLISHED' || row.car.status === 'RESERVED') && (
            <Button variant="outline" size="sm" onClick={() => setSuspendTarget(row)}>
              {t('vehicles.actions.suspend')}
            </Button>
          )}
          {row.car.status === 'SUSPENDED' && (
            <Button variant="outline" size="sm" onClick={() => setRestoreTarget(row)}>
              {t('vehicles.actions.restore')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;
  const rows = vehiclesQuery.data?.rows ?? [];
  const selectedRows = rows.filter((row) => selectedIds.has(row.car.id));
  const canBulkModerate =
    selectedRows.length > 0 && selectedRows.every((row) => row.car.status === 'PENDING_REVIEW');

  const bulkActionsBar = (
    <>
      <span className="text-sm font-medium text-foreground">
        {t('vehicles.bulk.selectedCount', { count: selectedIds.size })}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={!canBulkModerate}
        loading={bulkApprove.isPending}
        onClick={handleBulkApprove}
      >
        {t('vehicles.bulk.approve')}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!canBulkModerate}
        onClick={() => setBulkRejectOpen(true)}
      >
        {t('vehicles.bulk.reject')}
      </Button>
      {!canBulkModerate && (
        <span className="text-xs text-muted-foreground">{t('vehicles.bulk.ineligibleNote')}</span>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="ms-auto"
        onClick={() => setSelectedIds(new Set())}
      >
        {t('common.clearSelection')}
      </Button>
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('vehicles.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('vehicles.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['total', stats?.total],
            ['pendingReview', stats?.pendingReview],
            ['approved', stats?.approved],
            ['rejected', stats?.rejected],
            ['reserved', stats?.reserved],
            ['sold', stats?.sold],
            ['suspended', stats?.suspended],
            ['archived', stats?.archived],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`vehicles.stats.${key}`)}</CardTitle>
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
            placeholder={t('vehicles.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('vehicles.filters.status')}
            value={status}
            onChange={(event) =>
              resetToFirstPage(setStatus)(event.target.value as VehicleListStatusFilter)
            }
            options={[
              { value: 'all', label: t('vehicles.filters.allStatuses') },
              ...VALID_STATUSES.map((value) => ({ value, label: t(`listingStatuses.${value}`) })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('vehicles.filters.brand')}
            value={brandId}
            onChange={(event) => resetToFirstPage(setBrandId)(event.target.value)}
            options={[
              { value: 'all', label: t('vehicles.filters.allBrands') },
              ...(brandsQuery.data ?? []).map((brand) => ({ value: brand.id, label: brand.name })),
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            label={t('vehicles.filters.bodyType')}
            value={bodyType}
            onChange={(event) =>
              resetToFirstPage(setBodyType)(event.target.value as BodyTypeEnum | 'all')
            }
            options={[
              { value: 'all', label: t('vehicles.filters.allBodyTypes') },
              ...BODY_TYPES.map((value) => ({ value, label: t(`bodyTypes.${value}`) })),
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            label={t('vehicles.filters.fuelType')}
            value={fuelType}
            onChange={(event) =>
              resetToFirstPage(setFuelType)(event.target.value as FuelTypeEnum | 'all')
            }
            options={[
              { value: 'all', label: t('vehicles.filters.allFuelTypes') },
              ...FUEL_TYPES.map((value) => ({ value, label: t(`fuelTypes.${value}`) })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('vehicles.filters.transmission')}
            value={transmission}
            onChange={(event) =>
              resetToFirstPage(setTransmission)(event.target.value as TransmissionTypeEnum | 'all')
            }
            options={[
              { value: 'all', label: t('vehicles.filters.allTransmissions') },
              ...TRANSMISSION_TYPES.map((value) => ({
                value,
                label: t(`transmissionTypes.${value}`),
              })),
            ]}
          />
        </div>
        <div className="w-28">
          <Input
            type="number"
            label={t('vehicles.filters.priceMin')}
            value={priceMinInput}
            onChange={(event) => resetToFirstPage(setPriceMinInput)(event.target.value)}
          />
        </div>
        <div className="w-28">
          <Input
            type="number"
            label={t('vehicles.filters.priceMax')}
            value={priceMaxInput}
            onChange={(event) => resetToFirstPage(setPriceMaxInput)(event.target.value)}
          />
        </div>
        <div className="w-24">
          <Input
            type="number"
            label={t('vehicles.filters.yearMin')}
            value={yearMinInput}
            onChange={(event) => resetToFirstPage(setYearMinInput)(event.target.value)}
          />
        </div>
        <div className="w-24">
          <Input
            type="number"
            label={t('vehicles.filters.yearMax')}
            value={yearMaxInput}
            onChange={(event) => resetToFirstPage(setYearMaxInput)(event.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('vehicles.filters.sort')}
            value={sort}
            onChange={(event) =>
              resetToFirstPage(setSort)(event.target.value as VehicleListSortKey)
            }
            options={[
              { value: 'newest', label: t('vehicles.sortOptions.newest') },
              { value: 'oldest', label: t('vehicles.sortOptions.oldest') },
              { value: 'price_low_high', label: t('vehicles.sortOptions.priceLowHigh') },
              { value: 'price_high_low', label: t('vehicles.sortOptions.priceHighLow') },
              { value: 'year_newest', label: t('vehicles.sortOptions.yearNewest') },
              { value: 'year_oldest', label: t('vehicles.sortOptions.yearOldest') },
              { value: 'most_viewed', label: t('vehicles.sortOptions.mostViewed') },
              { value: 'recently_updated', label: t('vehicles.sortOptions.recentlyUpdated') },
            ]}
          />
        </div>
        <div className="w-28">
          <Select
            label={t('vehicles.filters.pageSize')}
            value={String(pageSize)}
            onChange={(event) => resetToFirstPage(setPageSize)(Number(event.target.value))}
            options={PAGE_SIZE_OPTIONS.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
          />
        </div>
      </div>

      {vehiclesQuery.isError ? (
        <ErrorState error={vehiclesQuery.error} onRetry={() => void vehiclesQuery.refetch()} />
      ) : vehiclesQuery.data &&
        vehiclesQuery.data.rows.length === 0 &&
        !vehiclesQuery.isFetching ? (
        <EmptyState
          title={t('vehicles.empty.title')}
          description={t('vehicles.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.car.id}
            onRowClick={(row) => navigate(`/vehicles/${row.car.id}`)}
            isLoading={vehiclesQuery.isPending}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            bulkActionsBar={bulkActionsBar}
          />
          <PaginationBar
            page={page}
            pageSize={pageSize}
            totalCount={vehiclesQuery.data?.totalCount ?? 0}
            onPageChange={handlePageChange}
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
        title={t('vehicles.reject.title', { title: rejectTarget?.car.title || '' })}
        description={t('vehicles.reject.description')}
        confirmLabel={t('vehicles.reject.confirm')}
        variant="destructive"
        loading={reject.isPending}
        reason={{
          value: reason,
          onChange: setReason,
          label: t('vehicles.reject.reasonLabel'),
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
        title={t('vehicles.suspend.title', { title: suspendTarget?.car.title || '' })}
        description={t('vehicles.suspend.description')}
        confirmLabel={t('vehicles.suspend.confirm')}
        variant="destructive"
        loading={suspend.isPending}
        reason={{
          value: reason,
          onChange: setReason,
          label: t('vehicles.suspend.reasonLabel'),
          required: true,
        }}
      />

      <ConfirmDialog
        open={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={confirmRestore}
        title={t('vehicles.restore.title', { title: restoreTarget?.car.title || '' })}
        description={t('vehicles.restore.description')}
        confirmLabel={t('vehicles.restore.confirm')}
        loading={restore.isPending}
      />

      <ConfirmDialog
        open={bulkRejectOpen}
        onClose={() => {
          setBulkRejectOpen(false);
          setReason('');
        }}
        onConfirm={confirmBulkReject}
        title={t('vehicles.bulk.rejectTitle', { count: selectedIds.size })}
        description={t('vehicles.reject.description')}
        confirmLabel={t('vehicles.reject.confirm')}
        variant="destructive"
        loading={bulkReject.isPending}
        reason={{
          value: reason,
          onChange: setReason,
          label: t('vehicles.reject.reasonLabel'),
          required: true,
        }}
      />
    </div>
  );
}
