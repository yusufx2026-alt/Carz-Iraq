import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';

import { MetadataView } from '@/components/common/metadata-view';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { AUDIT_ACTIONS, type AuditSeverity } from '@/constants/activityActions';
import { useAuditableAdmins } from '@/features/audit/useAuditableAdmins';
import { useAuditLogs } from '@/features/audit/useAuditLogs';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type {
  AuditListActionFilter,
  AuditListRow,
  AuditListSeverityFilter,
} from '@/services/audit.service';

const PAGE_SIZE = 25;
const SEVERITIES: AuditSeverity[] = ['HIGH', 'NORMAL', 'LOW'];
const SEVERITY_BADGE_VARIANT: Record<AuditSeverity, BadgeProps['variant']> = {
  LOW: 'secondary',
  NORMAL: 'warning',
  HIGH: 'destructive',
};

export function AuditPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  // SettingsPage's Change History link lands here with ?action=setting.updated (Prompt 25 §31).
  const initialAction = searchParams.get('action');
  const [search, setSearch] = useState('');
  const [action, setAction] = useState<AuditListActionFilter>(
    initialAction && (AUDIT_ACTIONS as readonly string[]).includes(initialAction)
      ? (initialAction as AuditListActionFilter)
      : 'all',
  );
  const [adminId, setAdminId] = useState<string | 'all'>('all');
  const [severity, setSeverity] = useState<AuditListSeverityFilter>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [detailRow, setDetailRow] = useState<AuditListRow | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const adminsQuery = useAuditableAdmins();
  const auditQuery = useAuditLogs({
    search: debouncedSearch,
    action,
    adminId,
    severity,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : null,
    dateTo: dateTo ? new Date(dateTo).toISOString() : null,
    page,
    pageSize: PAGE_SIZE,
  });

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const columns: DataTableColumn<AuditListRow>[] = [
    {
      key: 'created_at',
      header: t('audit.table.timestamp'),
      render: (row) => new Date(row.entry.created_at).toLocaleString(),
    },
    {
      key: 'admin',
      header: t('audit.table.admin'),
      render: (row) => row.adminName || t('audit.table.systemActor'),
    },
    {
      key: 'action',
      header: t('audit.table.action'),
      render: (row) => t(`auditActions.${row.entry.action}`, row.entry.action),
    },
    {
      key: 'entity',
      header: t('audit.table.entity'),
      render: (row) => (
        <span className="font-mono text-xs text-foreground">
          {row.entry.entity_type} · {row.entry.entity_id.slice(0, 8)}…
        </span>
      ),
    },
    {
      key: 'severity',
      header: t('audit.table.severity'),
      render: (row) => (
        <Badge variant={SEVERITY_BADGE_VARIANT[row.severity]} dot>
          {t(`auditSeverities.${row.severity}`)}
        </Badge>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <div>
          <h1 className="text-xl font-semibold text-foreground">{t('audit.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('audit.subtitle')}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('audit.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-48">
          <Select
            label={t('audit.filters.admin')}
            value={adminId}
            onChange={(event) => resetToFirstPage(setAdminId)(event.target.value)}
            options={[
              { value: 'all', label: t('audit.filters.allAdmins') },
              ...(adminsQuery.data ?? []).map((admin) => ({
                value: admin.id,
                label: admin.full_name || admin.id,
              })),
            ]}
          />
        </div>
        <div className="w-52">
          <Select
            label={t('audit.filters.action')}
            value={action}
            onChange={(event) =>
              resetToFirstPage(setAction)(event.target.value as AuditListActionFilter)
            }
            options={[
              { value: 'all', label: t('audit.filters.allActions') },
              ...AUDIT_ACTIONS.map((value) => ({
                value,
                label: t(`auditActions.${value}`, value),
              })),
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            label={t('audit.filters.severity')}
            value={severity}
            onChange={(event) =>
              resetToFirstPage(setSeverity)(event.target.value as AuditListSeverityFilter)
            }
            options={[
              { value: 'all', label: t('audit.filters.allSeverities') },
              ...SEVERITIES.map((value) => ({ value, label: t(`auditSeverities.${value}`) })),
            ]}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('audit.filters.dateFrom')}
            value={dateFrom}
            onChange={(event) => resetToFirstPage(setDateFrom)(event.target.value)}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('audit.filters.dateTo')}
            value={dateTo}
            onChange={(event) => resetToFirstPage(setDateTo)(event.target.value)}
          />
        </div>
      </div>

      {auditQuery.isError ? (
        <ErrorState error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
      ) : auditQuery.data && auditQuery.data.rows.length === 0 && !auditQuery.isFetching ? (
        <EmptyState title={t('audit.empty.title')} description={t('audit.empty.description')} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={auditQuery.data?.rows ?? []}
            getRowId={(row) => row.entry.id}
            onRowClick={setDetailRow}
            isLoading={auditQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={auditQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <Dialog
        open={!!detailRow}
        onClose={() => setDetailRow(null)}
        title={detailRow ? t(`auditActions.${detailRow.entry.action}`, detailRow.entry.action) : ''}
        description={t('audit.detail.immutableNotice')}
      >
        {detailRow && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('audit.table.admin')}</span>
                <span className="text-foreground">
                  {detailRow.adminName || t('audit.table.systemActor')}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('audit.table.severity')}</span>
                <Badge variant={SEVERITY_BADGE_VARIANT[detailRow.severity]} dot>
                  {t(`auditSeverities.${detailRow.severity}`)}
                </Badge>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('audit.table.entity')}</span>
                <span className="text-foreground">
                  {detailRow.entry.entity_type} · {detailRow.entry.entity_id}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t('audit.table.timestamp')}</span>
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
