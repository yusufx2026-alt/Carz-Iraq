import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  Car,
  Flag,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { DataTable, type DataTableColumn, PaginationBar } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/features/auth/useAuth';
import { useAdminNotifications } from '@/features/notifications/useAdminNotifications';
import { useNotificationMutations } from '@/features/notifications/useNotificationMutations';
import { useNotificationStatistics } from '@/features/notifications/useNotificationStatistics';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  getNotificationDestination,
  type NotificationListPriorityFilter,
  type NotificationListTypeFilter,
  type NotificationTab,
} from '@/services/notifications.service';
import { toast } from '@/stores/toastStore';
import type { NotificationPriorityEnum, NotificationTypeEnum } from '@/types/database.types';

type Notification =
  import('@/types/database.types').Database['public']['Tables']['notifications']['Row'];

const PAGE_SIZE = 25;
const TABS: NotificationTab[] = [
  'all',
  'unread',
  'system',
  'moderation',
  'reports',
  'appointments',
];
const TYPES: NotificationTypeEnum[] = [
  'MESSAGE',
  'APPOINTMENT',
  'APPOINTMENT_CONFLICT',
  'LISTING_STATUS',
  'FAVORITE_PRICE_DROP',
  'REPORT_UPDATE',
  'NEW_REPORT',
  'CRITICAL_REPORT',
  'VERIFICATION',
  'NEW_DEALER',
  'NEW_SHOWROOM',
  'NEW_VEHICLE_SUBMISSION',
  'SYSTEM',
  'SYSTEM_ALERT',
  'SYSTEM_ANNOUNCEMENT',
  'NEW_CAR_REQUEST',
  'NEW_CAR_REQUEST_RESPONSE',
  'CAR_REQUEST_STATUS',
];
const PRIORITIES: NotificationPriorityEnum[] = ['CRITICAL', 'HIGH', 'NORMAL', 'LOW'];

// NEW_CAR_REQUEST / NEW_CAR_REQUEST_RESPONSE / CAR_REQUEST_STATUS are never
// actually created for an ADMIN/SUPER_ADMIN profile_id (Prompt 23's matching
// engine only ever notifies dealers and customers) -- included here purely
// so this Record stays exhaustive against the full NotificationTypeEnum.
const ICON_BY_TYPE: Record<NotificationTypeEnum, typeof Bell> = {
  MESSAGE: MessageSquare,
  APPOINTMENT: Calendar,
  APPOINTMENT_CONFLICT: AlertTriangle,
  LISTING_STATUS: Car,
  FAVORITE_PRICE_DROP: Car,
  REPORT_UPDATE: Flag,
  NEW_REPORT: Flag,
  CRITICAL_REPORT: AlertTriangle,
  VERIFICATION: ShieldCheck,
  NEW_DEALER: Building2,
  NEW_SHOWROOM: Building2,
  NEW_VEHICLE_SUBMISSION: Car,
  SYSTEM: Bell,
  SYSTEM_ALERT: AlertTriangle,
  SYSTEM_ANNOUNCEMENT: Megaphone,
  NEW_CAR_REQUEST: Tag,
  NEW_CAR_REQUEST_RESPONSE: Tag,
  CAR_REQUEST_STATUS: Tag,
};

const PRIORITY_BADGE_VARIANT: Record<
  NotificationPriorityEnum,
  'secondary' | 'warning' | 'destructive'
> = {
  LOW: 'secondary',
  NORMAL: 'secondary',
  HIGH: 'warning',
  CRITICAL: 'destructive',
};

function NotificationDetailDialog({
  notification,
  onClose,
}: {
  notification: Notification | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  if (!notification) return null;

  return (
    <Dialog open={!!notification} onClose={onClose} title={notification.title}>
      <div className="flex flex-col gap-3 text-sm">
        {notification.body && <p className="text-foreground">{notification.body}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">{t('notifications.detail.type')}</span>
            <span className="text-foreground">{t(`notificationTypes.${notification.type}`)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">
              {t('notifications.detail.priority')}
            </span>
            <Badge variant={PRIORITY_BADGE_VARIANT[notification.priority]} dot>
              {t(`notificationPriorities.${notification.priority}`)}
            </Badge>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">
              {t('notifications.detail.status')}
            </span>
            <span className="text-foreground">
              {notification.is_read
                ? t('notifications.detail.read')
                : t('notifications.detail.unread')}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">
              {t('notifications.detail.created')}
            </span>
            <span className="text-foreground">
              {new Date(notification.created_at).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isSuperAdmin } = useAuth();

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<NotificationTab>('all');
  const [type, setType] = useState<NotificationListTypeFilter>('all');
  const [priority, setPriority] = useState<NotificationListPriorityFilter>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detailNotification, setDetailNotification] = useState<Notification | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const statsQuery = useNotificationStatistics();
  const notificationsQuery = useAdminNotifications({
    search: debouncedSearch,
    tab,
    type,
    priority,
    dateFrom: dateFrom ? new Date(dateFrom).toISOString() : null,
    dateTo: dateTo ? new Date(dateTo).toISOString() : null,
    page,
    pageSize: PAGE_SIZE,
  });
  const { markRead, markAllRead, markSelectedRead } = useNotificationMutations();

  function resetToFirstPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
      setSelectedIds(new Set());
    };
  }

  function openNotification(notification: Notification) {
    if (!notification.is_read) markRead.mutate(notification.id);
    const destination = getNotificationDestination(notification);
    if (destination) navigate(destination);
    else setDetailNotification(notification);
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const rows = notificationsQuery.data?.rows ?? [];
  const columns: DataTableColumn<Notification>[] = [
    {
      key: 'select',
      header: '',
      className: 'w-8',
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedIds.has(row.id)}
          onClick={(event) => event.stopPropagation()}
          onChange={() => toggleSelected(row.id)}
          aria-label={t('notifications.table.selectRow')}
          className="h-4 w-4 rounded border-input accent-primary"
        />
      ),
    },
    {
      key: 'icon',
      header: '',
      className: 'w-8',
      render: (row) => {
        const Icon = ICON_BY_TYPE[row.type] ?? Bell;
        return <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />;
      },
    },
    {
      key: 'title',
      header: t('notifications.table.title'),
      render: (row) => (
        <div className="flex flex-col">
          <span className={row.is_read ? 'text-foreground' : 'font-semibold text-foreground'}>
            {row.title}
          </span>
          {row.body && (
            <span className="max-w-xs truncate text-xs text-muted-foreground">{row.body}</span>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: t('notifications.table.type'),
      render: (row) => t(`notificationTypes.${row.type}`),
    },
    {
      key: 'priority',
      header: t('notifications.table.priority'),
      render: (row) => (
        <Badge variant={PRIORITY_BADGE_VARIANT[row.priority]} dot>
          {t(`notificationPriorities.${row.priority}`)}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: t('notifications.table.status'),
      render: (row) => (
        <Badge variant={row.is_read ? 'secondary' : 'default'} dot>
          {row.is_read ? t('notifications.detail.read') : t('notifications.detail.unread')}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: t('notifications.table.created'),
      render: (row) => new Date(row.created_at).toLocaleString(),
    },
    {
      key: 'actions',
      header: t('notifications.table.actions'),
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          {!row.is_read && (
            <Button
              variant="outline"
              size="sm"
              disabled={markRead.isPending}
              onClick={() => markRead.mutate(row.id)}
            >
              {t('notifications.actions.markRead')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const stats = statsQuery.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{t('notifications.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('notifications.subtitle')}</p>
        </div>
        {isSuperAdmin && (
          <Button onClick={() => navigate('/notifications/create')}>
            {t('notifications.actions.createAnnouncement')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['total', stats?.total],
            ['unread', stats?.unread],
            ['highPriority', stats?.highPriority],
            ['critical', stats?.critical],
          ] as const
        ).map(([key, value]) => (
          <Card key={key} className="p-4">
            <CardHeader className="p-0">
              <CardTitle className="p-0 text-xs">{t(`notifications.stats.${key}`)}</CardTitle>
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
            variant={tab === tabOption ? 'default' : 'outline'}
            size="sm"
            onClick={() => resetToFirstPage(setTab)(tabOption)}
          >
            {t(`notifications.tabs.${tabOption}`)}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <Input
            placeholder={t('notifications.searchPlaceholder')}
            value={search}
            onChange={(event) => resetToFirstPage(setSearch)(event.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            label={t('notifications.filters.type')}
            value={type}
            onChange={(event) =>
              resetToFirstPage(setType)(event.target.value as NotificationListTypeFilter)
            }
            options={[
              { value: 'all', label: t('notifications.filters.allTypes') },
              ...TYPES.map((value) => ({ value, label: t(`notificationTypes.${value}`) })),
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            label={t('notifications.filters.priority')}
            value={priority}
            onChange={(event) =>
              resetToFirstPage(setPriority)(event.target.value as NotificationListPriorityFilter)
            }
            options={[
              { value: 'all', label: t('notifications.filters.allPriorities') },
              ...PRIORITIES.map((value) => ({
                value,
                label: t(`notificationPriorities.${value}`),
              })),
            ]}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('notifications.filters.dateFrom')}
            value={dateFrom}
            onChange={(event) => resetToFirstPage(setDateFrom)(event.target.value)}
          />
        </div>
        <div className="w-36">
          <Input
            type="date"
            label={t('notifications.filters.dateTo')}
            value={dateTo}
            onChange={(event) => resetToFirstPage(setDateTo)(event.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button
              variant="outline"
              size="sm"
              loading={markSelectedRead.isPending}
              onClick={() =>
                markSelectedRead.mutate([...selectedIds], {
                  onSuccess: () => {
                    setSelectedIds(new Set());
                    toast.success(t('notifications.markSelectedSuccess'));
                  },
                })
              }
            >
              {t('notifications.actions.markSelectedRead', { count: selectedIds.size })}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            loading={markAllRead.isPending}
            onClick={() =>
              markAllRead.mutate(undefined, {
                onSuccess: () => toast.success(t('notifications.markAllSuccess')),
              })
            }
          >
            {t('notifications.actions.markAllRead')}
          </Button>
        </div>
      </div>

      {notificationsQuery.isError ? (
        <ErrorState
          error={notificationsQuery.error}
          onRetry={() => void notificationsQuery.refetch()}
        />
      ) : notificationsQuery.data &&
        notificationsQuery.data.rows.length === 0 &&
        !notificationsQuery.isFetching ? (
        <EmptyState
          title={t('notifications.empty.title')}
          description={t('notifications.empty.description')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.id}
            onRowClick={openNotification}
            isLoading={notificationsQuery.isPending}
          />
          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={notificationsQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <NotificationDetailDialog
        notification={detailNotification}
        onClose={() => setDetailNotification(null)}
      />
    </div>
  );
}
