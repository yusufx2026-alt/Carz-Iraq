import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MetadataView } from '@/components/common/metadata-view';
import { Badge } from '@/components/ui/badge';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ACTIVITY_CATEGORIES } from '@/constants/activityActions';
import { useActivity } from '@/features/activity/useActivity';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  ActivityDateRangeFilter,
  ActivityListCategoryFilter,
  ActivityListRow,
} from '@/services/activity.service';

const PAGE_SIZE_OPTIONS = [25, 50, 100];
const DATE_RANGES: Exclude<ActivityDateRangeFilter, 'all'>[] = [
  'today',
  'yesterday',
  'last7',
  'last30',
  'custom',
];

export function ActivityPage() {
  const { t } = useTranslation();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ActivityListCategoryFilter>('all');
  const [dateRange, setDateRange] = useState<ActivityDateRangeFilter>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [detailRow, setDetailRow] = useState<ActivityListRow | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const activityQuery = useActivity({
    search: debouncedSearch,
    category,
    dateRange,
    dateFrom: customFrom ? new Date(customFrom).toISOString() : null,
    dateTo: customTo ? new Date(customTo).toISOString() : null,
    page,
    pageSize,
  });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const columns: DataTableColumn<ActivityListRow>[] = [
    {
      key: 'created_at',
      header: t('activity.table.timestamp'),
      render: (row) => new Date(row.entry.created_at).toLocaleString(),
    },
    {
      key: 'actor',
      header: t('activity.table.actor'),
      render: (row) => {
        const actorTypeKey = `actorTypes.${row.actorType}`;
        return (
          <div className="flex flex-col">
            <span className="text-foreground">
              {row.actorName || t(actorTypeKey, { defaultValue: actorTypeKey })}
            </span>
            <span className="text-xs text-muted-foreground">
              {t(actorTypeKey, { defaultValue: actorTypeKey })}
            </span>
          </div>
        );
      },
    },
    {
      key: 'action',
      header: t('activity.table.action'),
      render: (row) => (
        <span className="font-mono text-xs text-foreground">{row.entry.action}</span>
      ),
    },
    {
      key: 'category',
      header: t('activity.table.category'),
      render: (row) => <Badge variant="outline">{t(`activityCategories.${row.category}`)}</Badge>,
    },
    {
      key: 'entity',
      header: t('activity.table.entity'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-foreground">{row.entry.entity_type}</span>
          <span className="font-mono text-xs text-muted-foreground">
            {row.entry.entity_id.slice(0, 8)}…
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('activity.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('activity.subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('activity.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('activity.filters.category')}
            value={category}
            onChange={(event) =>
              resetToFirstPage(setCategory)(event.target.value as ActivityListCategoryFilter)
            }
            options={[
              { value: 'all', label: t('activity.filters.allCategories') },
              ...ACTIVITY_CATEGORIES.map((value) => ({
                value,
                label: t(`activityCategories.${value}`),
              })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('activity.filters.dateRange')}
            value={dateRange}
            onChange={(event) =>
              resetToFirstPage(setDateRange)(event.target.value as ActivityDateRangeFilter)
            }
            options={[
              { value: 'all', label: t('activity.filters.allTime') },
              ...DATE_RANGES.map((value) => ({ value, label: t(`activity.dateRanges.${value}`) })),
            ]}
          />
        </div>
        {dateRange === 'custom' && (
          <>
            <div className="w-36">
              <Input
                type="date"
                label={t('activity.filters.dateFrom')}
                value={customFrom}
                onChange={(event) => resetToFirstPage(setCustomFrom)(event.target.value)}
              />
            </div>
            <div className="w-36">
              <Input
                type="date"
                label={t('activity.filters.dateTo')}
                value={customTo}
                onChange={(event) => resetToFirstPage(setCustomTo)(event.target.value)}
              />
            </div>
          </>
        )}
        <div className="w-28">
          <Select
            label={t('activity.filters.pageSize')}
            value={String(pageSize)}
            onChange={(event) => resetToFirstPage(setPageSize)(Number(event.target.value))}
            options={PAGE_SIZE_OPTIONS.map((value) => ({
              value: String(value),
              label: String(value),
            }))}
          />
        </div>
      </div>

      {activityQuery.isError ? (
        <ErrorState error={activityQuery.error} onRetry={() => void activityQuery.refetch()} />
      ) : activityQuery.data &&
        activityQuery.data.rows.length === 0 &&
        !activityQuery.isFetching ? (
        <EmptyState
          title={t('activity.empty.title')}
          description={t('activity.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={activityQuery.data?.rows ?? []}
            getRowId={(row) => row.entry.id}
            onRowClick={setDetailRow}
            isLoading={activityQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={pageSize}
            totalCount={activityQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <Dialog
        open={!!detailRow}
        onClose={() => setDetailRow(null)}
        title={detailRow ? t(`activityCategories.${detailRow.category}`) : ''}
      >
        {detailRow && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('activity.table.actor')}</span>
                <span className="text-foreground">
                  {detailRow.actorName ||
                    t(`actorTypes.${detailRow.actorType}`, {
                      defaultValue: `actorTypes.${detailRow.actorType}`,
                    })}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('activity.table.action')}</span>
                <span className="font-mono text-xs text-foreground">{detailRow.entry.action}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('activity.table.entity')}</span>
                <span className="text-foreground">
                  {detailRow.entry.entity_type} · {detailRow.entry.entity_id}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">
                  {t('activity.table.timestamp')}
                </span>
                <span className="text-foreground">
                  {new Date(detailRow.entry.created_at).toLocaleString()}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">{t('activity.detail.metadata')}</span>
              <MetadataView metadata={detailRow.entry.metadata} />
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
