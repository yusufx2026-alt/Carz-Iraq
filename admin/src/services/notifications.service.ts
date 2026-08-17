import type {
  NotificationAudienceEnum,
  NotificationPriorityEnum,
  NotificationTypeEnum,
} from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

type Notification =
  import('@/types/database.types').Database['public']['Tables']['notifications']['Row'];
type SystemNotification =
  import('@/types/database.types').Database['public']['Tables']['system_notifications']['Row'];

export type NotificationTab =
  'all' | 'unread' | 'system' | 'moderation' | 'reports' | 'appointments';
export type NotificationListTypeFilter = NotificationTypeEnum | 'all';
export type NotificationListPriorityFilter = NotificationPriorityEnum | 'all';

/** Powers the Notifications ├── All/Unread/System/Moderation/Reports/Appointments tabs (Prompt 22 §2) without a separate query per tab. */
const TAB_TYPES: Record<Exclude<NotificationTab, 'all' | 'unread'>, NotificationTypeEnum[]> = {
  system: ['SYSTEM', 'SYSTEM_ALERT', 'SYSTEM_ANNOUNCEMENT', 'VERIFICATION'],
  moderation: ['NEW_DEALER', 'NEW_SHOWROOM', 'NEW_VEHICLE_SUBMISSION', 'LISTING_STATUS'],
  reports: ['NEW_REPORT', 'CRITICAL_REPORT', 'REPORT_UPDATE'],
  appointments: ['APPOINTMENT', 'APPOINTMENT_CONFLICT'],
};

export interface NotificationListParams {
  search: string;
  tab: NotificationTab;
  type: NotificationListTypeFilter;
  priority: NotificationListPriorityFilter;
  dateFrom: string | null;
  dateTo: string | null;
  page: number;
  pageSize: number;
}

export interface NotificationListResult {
  rows: Notification[];
  totalCount: number;
}

async function currentProfileId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw toAppError(error);
  if (!data.user) throw new Error('Not authenticated');
  return data.user.id;
}

/** Every notification a client reads is already scoped to `profile_id = auth.uid()` by RLS (notifications_select_own) -- the .eq() below is belt-and-suspenders for a correct query plan, not the security boundary. */
export async function getAdminNotifications(
  params: NotificationListParams,
): Promise<NotificationListResult> {
  const myId = await currentProfileId();
  let query = supabase.from('notifications').select('*', { count: 'exact' }).eq('profile_id', myId);

  if (params.tab === 'unread') query = query.eq('is_read', false);
  else if (params.tab !== 'all') query = query.in('type', TAB_TYPES[params.tab]);

  if (params.type !== 'all') query = query.eq('type', params.type);
  if (params.priority !== 'all') query = query.eq('priority', params.priority);
  if (params.dateFrom) query = query.gte('created_at', params.dateFrom);
  if (params.dateTo) query = query.lte('created_at', params.dateTo);

  const term = params.search.trim();
  if (term) {
    const sanitized = term.replace(/[,()]/g, '');
    query = query.or(`title.ilike.%${sanitized}%,body.ilike.%${sanitized}%`);
  }

  query = query.order('created_at', { ascending: false });
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);
  return { rows: data ?? [], totalCount: count ?? 0 };
}

export interface NotificationStatistics {
  total: number;
  unread: number;
  highPriority: number;
  critical: number;
}

/** Server-side aggregate counts (head: true) -- never computed client-side from one paginated page (Prompt 22 §35). */
export async function getNotificationStatistics(): Promise<NotificationStatistics> {
  const myId = await currentProfileId();
  const headCount = () =>
    supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('profile_id', myId);

  const [total, unread, highPriority, critical] = await Promise.all([
    headCount(),
    headCount().eq('is_read', false),
    headCount().eq('priority', 'HIGH'),
    headCount().eq('priority', 'CRITICAL'),
  ]);
  for (const result of [total, unread, highPriority, critical]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    unread: unread.count ?? 0,
    highPriority: highPriority.count ?? 0,
    critical: critical.count ?? 0,
  };
}

/**
 * The one query the header badge and every page share (Prompt 22 §8: "Do
 * not create a separate unread-count query for every Admin page") -- a
 * single cheap head-count, reused via one React Query key.
 */
export async function getUnreadCount(): Promise<number> {
  const myId = await currentProfileId();
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('profile_id', myId)
    .eq('is_read', false);
  if (error) throw toAppError(error);
  return count ?? 0;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId);
  if (error) throw toAppError(error);
}

/** RLS (notifications_update_own) already scopes this to the caller's own rows -- the .eq('profile_id', ...) below just narrows which of those rows the UPDATE touches. */
export async function markAllNotificationsRead(): Promise<void> {
  const myId = await currentProfileId();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('profile_id', myId)
    .eq('is_read', false);
  if (error) throw toAppError(error);
}

/** Mark Selected as Read (Prompt 22 §38) -- deliberately no bulk-delete counterpart; notifications stay available for historical reference. */
export async function markSelectedNotificationsRead(notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .in('id', notificationIds);
  if (error) throw toAppError(error);
}

/**
 * Deep-links a notification into an existing Admin module (Prompt 22 §10) --
 * never a new destination screen. Returns null for types with no dedicated
 * admin screen to land on (a plain SYSTEM/MESSAGE/price-drop notification).
 */
export function getNotificationDestination(notification: Notification): string | null {
  const data = (notification.data ?? {}) as Record<string, unknown>;
  const dealerId = typeof data.dealer_id === 'string' ? data.dealer_id : null;
  const reportId = typeof data.report_id === 'string' ? data.report_id : null;
  const appointmentId = typeof data.appointment_id === 'string' ? data.appointment_id : null;
  const carId = typeof data.car_id === 'string' ? data.car_id : null;

  switch (notification.type) {
    case 'NEW_DEALER':
    case 'VERIFICATION':
      return dealerId ? `/dealers/${dealerId}` : '/dealers';
    case 'NEW_SHOWROOM':
      return dealerId ? `/dealers/${dealerId}` : '/dealers';
    case 'NEW_VEHICLE_SUBMISSION':
      return '/vehicles?status=PENDING_REVIEW';
    case 'LISTING_STATUS':
      return carId ? `/vehicles/${carId}` : '/vehicles';
    case 'NEW_REPORT':
    case 'CRITICAL_REPORT':
    case 'REPORT_UPDATE':
      return reportId ? `/reports/${reportId}` : '/reports';
    case 'APPOINTMENT':
      return appointmentId ? `/appointments/${appointmentId}` : '/appointments';
    case 'APPOINTMENT_CONFLICT':
      return appointmentId ? `/appointments/${appointmentId}` : '/appointments?conflicts=1';
    default:
      return null;
  }
}

// ----------------------------------------------------------------------------
// System notifications (admin-authored announcements)
// ----------------------------------------------------------------------------

export interface SystemNotificationListResult {
  rows: SystemNotification[];
  totalCount: number;
}

export async function getSystemNotifications(
  page: number,
  pageSize: number,
): Promise<SystemNotificationListResult> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from('system_notifications')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);
  if (error) throw toAppError(error);
  return { rows: data ?? [], totalCount: count ?? 0 };
}

export interface CreateSystemNotificationInput {
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  priority: NotificationPriorityEnum;
  audience: NotificationAudienceEnum;
  targetProfileId?: string | null;
  targetDealerId?: string | null;
  scheduledAt?: string | null;
  expiresAt?: string | null;
  sendNow: boolean;
}

/**
 * RLS (system_notifications_insert_super_admin_only) is the real
 * authorization boundary -- a non-Super-Admin's insert is rejected by the
 * database regardless of what this function sends. system_notifications_
 * audit_created fires unconditionally on insert (Prompt 22 §29), so the
 * client cannot opt out of the audit trail.
 */
export async function createSystemNotification(
  input: CreateSystemNotificationInput,
): Promise<SystemNotification> {
  const myId = await currentProfileId();
  const { data, error } = await supabase
    .from('system_notifications')
    .insert({
      title_en: input.titleEn,
      title_ar: input.titleAr,
      message_en: input.messageEn,
      message_ar: input.messageAr,
      priority: input.priority,
      audience: input.audience,
      target_profile_id: input.targetProfileId ?? null,
      target_dealer_id: input.targetDealerId ?? null,
      scheduled_at: input.scheduledAt ?? null,
      expires_at: input.expiresAt ?? null,
      created_by: myId,
    })
    .select('*')
    .single();
  if (error) throw toAppError(error);

  if (input.sendNow) {
    await publishSystemNotification(data.id);
    const { data: refreshed, error: refreshError } = await supabase
      .from('system_notifications')
      .select('*')
      .eq('id', data.id)
      .single();
    if (refreshError) throw toAppError(refreshError);
    return refreshed;
  }

  return data;
}

export async function publishSystemNotification(systemNotificationId: string): Promise<void> {
  const { error } = await supabase.rpc('publish_system_notification', {
    notification_id: systemNotificationId,
  });
  if (error) throw toAppError(error);
}

/**
 * One subscription for the whole session (mounted once in AppLayout, not
 * per-page) -- the same "avoid polling, avoid a query per page" principle
 * as getUnreadCount() itself. Mirrors the mobile app's
 * subscribeToConversationMessages() channel/cleanup shape (the only other
 * Realtime subscription in this codebase).
 */
export function subscribeToOwnNotifications(
  profileId: string,
  onInsert: (payload: unknown) => void,
) {
  const channel = supabase
    .channel(`admin-notifications:${profileId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `profile_id=eq.${profileId}`,
      },
      onInsert,
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
