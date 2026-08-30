import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { RoleBadge } from '@/components/users/role-badge';
import { StatusBadge } from '@/components/users/status-badge';
import { UserAvatar } from '@/components/users/user-avatar';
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
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useBulkSuspendUsers } from '@/features/users/useBulkSuspendUsers';
import { useReactivateUser } from '@/features/users/useReactivateUser';
import { useSuspendUser } from '@/features/users/useSuspendUser';
import { useUserStatistics } from '@/features/users/useUserStatistics';
import { useUsers } from '@/features/users/useUsers';
import { toast } from '@/stores/toastStore';
import type { Profile } from '@/types/profile';
import type {
  UserListRoleFilter,
  UserListSortKey,
  UserListStatusFilter,
} from '@/services/users.service';

const PAGE_SIZE = 25;

const SORT_COLUMN_TO_KEY: Record<string, { asc: UserListSortKey; desc: UserListSortKey }> = {
  created_at: { asc: 'oldest', desc: 'newest' },
  full_name: { asc: 'name_asc', desc: 'name_desc' },
};

function toDataTableSort(sortKey: UserListSortKey): DataTableSort | undefined {
  if (sortKey === 'newest' || sortKey === 'oldest') {
    return { column: 'created_at', direction: sortKey === 'newest' ? 'desc' : 'asc' };
  }
  if (sortKey === 'name_asc' || sortKey === 'name_desc') {
    return { column: 'full_name', direction: sortKey === 'name_asc' ? 'asc' : 'desc' };
  }
  return undefined;
}

export function UsersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [role, setRole] = useState<UserListRoleFilter>('all');
  const [status, setStatus] = useState<UserListStatusFilter>('all');
  const [sort, setSort] = useState<UserListSortKey>('newest');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 300);

  const statsQuery = useUserStatistics();
  const usersQuery = useUsers({
    search: debouncedSearch,
    role,
    status,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  const suspendMutation = useSuspendUser();
  const reactivateMutation = useReactivateUser();
  const bulkSuspendMutation = useBulkSuspendUsers();
  const [suspendTarget, setSuspendTarget] = useState<Profile | null>(null);
  const [reactivateTarget, setReactivateTarget] = useState<Profile | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkSuspendOpen, setBulkSuspendOpen] = useState(false);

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

  function handleSortChange(column: string) {
    const mapping = SORT_COLUMN_TO_KEY[column];
    if (!mapping) return;
    const current = toDataTableSort(sort);
    const isSameColumnAscending = current?.column === column && current.direction === 'asc';
    setSort(isSameColumnAscending ? mapping.desc : mapping.asc);
  }

  function confirmSuspend() {
    if (!suspendTarget) return;
    suspendMutation.mutate(
      { userId: suspendTarget.id, reason: suspendReason },
      {
        onSuccess: () => {
          toast.success(t('users.suspendSuccess'));
          setSuspendTarget(null);
          setSuspendReason('');
        },
        onError: () => toast.error(t('users.mutationError')),
      },
    );
  }

  function confirmReactivate() {
    if (!reactivateTarget) return;
    reactivateMutation.mutate(reactivateTarget.id, {
      onSuccess: () => {
        toast.success(t('users.reactivateSuccess'));
        setReactivateTarget(null);
      },
      onError: () => toast.error(t('users.mutationError')),
    });
  }

  function confirmBulkSuspend() {
    bulkSuspendMutation.mutate(
      { userIds: Array.from(selectedIds), reason: suspendReason },
      {
        onSuccess: () => {
          toast.success(t('users.bulk.suspendSuccess'));
          setBulkSuspendOpen(false);
          setSelectedIds(new Set());
          setSuspendReason('');
        },
        onError: () => toast.error(t('users.mutationError')),
      },
    );
  }

  const columns: DataTableColumn<Profile>[] = [
    {
      key: 'user',
      header: t('users.table.user'),
      render: (user) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar name={user.full_name} avatarPath={user.avatar_url} />
          <span className="font-medium">{user.full_name || '—'}</span>
        </div>
      ),
    },
    { key: 'email', header: t('users.table.email'), render: (user) => user.email || '—' },
    {
      key: 'role',
      header: t('users.table.role'),
      render: (user) => <RoleBadge role={user.role} />,
    },
    { key: 'phone', header: t('users.table.phone'), render: (user) => user.phone || '—' },
    {
      key: 'status',
      header: t('users.table.status'),
      render: (user) => <StatusBadge status={user.status} />,
    },
    {
      key: 'created_at',
      header: t('users.table.created'),
      sortable: true,
      render: (user) => new Date(user.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: t('users.table.actions'),
      render: (user) => (
        <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => navigate(`/users/${user.id}`)}>
            {t('users.actions.view')}
          </Button>
          {user.status === 'SUSPENDED' ? (
            <Button variant="outline" size="sm" onClick={() => setReactivateTarget(user)}>
              {t('users.actions.reactivate')}
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setSuspendTarget(user)}>
              {t('users.actions.suspend')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;
  const rows = usersQuery.data?.rows ?? [];
  const selectedRows = rows.filter((user) => selectedIds.has(user.id));
  const canBulkSuspend =
    selectedRows.length > 0 && selectedRows.every((user) => user.status !== 'SUSPENDED');

  const bulkActionsBar = (
    <>
      <span className="text-sm font-medium text-foreground">
        {t('users.bulk.selectedCount', { count: selectedIds.size })}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={!canBulkSuspend}
        onClick={() => setBulkSuspendOpen(true)}
      >
        {t('users.bulk.suspend')}
      </Button>
      {!canBulkSuspend && (
        <span className="text-xs text-muted-foreground">{t('users.bulk.ineligibleNote')}</span>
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
        <h1 className="text-xl font-semibold text-foreground">{t('users.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('users.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['total', stats?.total],
            ['customers', stats?.customers],
            ['dealers', stats?.dealers],
            ['dealerStaff', stats?.dealerStaff],
            ['active', stats?.active],
            ['suspended', stats?.suspended],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`users.stats.${key}`)}</CardTitle>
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
            placeholder={t('users.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('users.filters.role')}
            value={role}
            onChange={(event) =>
              resetToFirstPage(setRole)(event.target.value as UserListRoleFilter)
            }
            options={[
              { value: 'all', label: t('users.filters.allRoles') },
              { value: 'CUSTOMER', label: t('roles.CUSTOMER') },
              { value: 'DEALER_OWNER', label: t('roles.DEALER_OWNER') },
              { value: 'DEALER_STAFF', label: t('roles.DEALER_STAFF') },
              { value: 'ADMIN', label: t('roles.ADMIN') },
              { value: 'SUPER_ADMIN', label: t('roles.SUPER_ADMIN') },
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('users.filters.status')}
            value={status}
            onChange={(event) =>
              resetToFirstPage(setStatus)(event.target.value as UserListStatusFilter)
            }
            options={[
              { value: 'all', label: t('users.filters.allStatuses') },
              { value: 'ACTIVE', label: t('statuses.ACTIVE') },
              { value: 'SUSPENDED', label: t('statuses.SUSPENDED') },
              { value: 'PENDING', label: t('statuses.PENDING') },
              { value: 'DEACTIVATED', label: t('statuses.DEACTIVATED') },
            ]}
          />
        </div>
      </div>

      {usersQuery.isError ? (
        <ErrorState error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
      ) : usersQuery.data && usersQuery.data.rows.length === 0 && !usersQuery.isFetching ? (
        <EmptyState title={t('users.empty.title')} description={t('users.empty.description')} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(user) => user.id}
            onRowClick={(user) => navigate(`/users/${user.id}`)}
            sort={toDataTableSort(sort)}
            onSortChange={handleSortChange}
            isLoading={usersQuery.isPending}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            bulkActionsBar={bulkActionsBar}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={usersQuery.data?.totalCount ?? 0}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <ConfirmDialog
        open={!!suspendTarget}
        onClose={() => {
          setSuspendTarget(null);
          setSuspendReason('');
        }}
        onConfirm={confirmSuspend}
        title={t('users.suspend.title', {
          name: suspendTarget?.full_name || suspendTarget?.email || '',
        })}
        description={t('users.suspend.description')}
        confirmLabel={t('users.suspend.confirm')}
        variant="destructive"
        loading={suspendMutation.isPending}
        reason={{
          value: suspendReason,
          onChange: setSuspendReason,
          label: t('users.suspend.reasonLabel'),
          required: true,
        }}
      />

      <ConfirmDialog
        open={!!reactivateTarget}
        onClose={() => setReactivateTarget(null)}
        onConfirm={confirmReactivate}
        title={t('users.reactivate.title', {
          name: reactivateTarget?.full_name || reactivateTarget?.email || '',
        })}
        description={t('users.reactivate.description')}
        confirmLabel={t('users.reactivate.confirm')}
        loading={reactivateMutation.isPending}
      />

      <ConfirmDialog
        open={bulkSuspendOpen}
        onClose={() => {
          setBulkSuspendOpen(false);
          setSuspendReason('');
        }}
        onConfirm={confirmBulkSuspend}
        title={t('users.bulk.suspendTitle', { count: selectedIds.size })}
        description={t('users.suspend.description')}
        confirmLabel={t('users.suspend.confirm')}
        variant="destructive"
        loading={bulkSuspendMutation.isPending}
        reason={{
          value: suspendReason,
          onChange: setSuspendReason,
          label: t('users.suspend.reasonLabel'),
          required: true,
        }}
      />
    </div>
  );
}
