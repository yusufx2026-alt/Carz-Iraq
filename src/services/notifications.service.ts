import { supabase } from '@/lib/supabase';
<<<<<<< HEAD
import type { Notification } from '@/types/notification';
import { toAppError } from '@/utils/errors';

export async function listNotifications(profileId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false });

=======
import type { NotificationTypeEnum } from '@/types/database.types';
import type { Notification } from '@/types/notification';
import { toAppError } from '@/utils/errors';

/**
 * Groups the 18 backend notification_type values into the tabs a customer
 * (and later, per Prompt 32, a dealer) actually cares about, rather than one
 * tab per type. "carRequests" only lists NEW_CAR_REQUEST_RESPONSE on the
 * customer side today -- CAR_REQUEST_STATUS (closed/cancelled/expired) is
 * only ever sent to the matched dealer side, not the requesting customer
 * (20260816092000_car_requests.sql's expiry/cancel/close trigger), and
 * NEW_CAR_REQUEST is dealer-only too -- both are included here anyway so
 * this same grouping works unchanged once a dealer uses it.
 */
export type NotificationCategory = 'all' | 'messages' | 'appointments' | 'carRequests' | 'system';

export const CATEGORY_TYPES: Record<
  Exclude<NotificationCategory, 'all'>,
  NotificationTypeEnum[]
> = {
  messages: ['MESSAGE'],
  appointments: ['APPOINTMENT', 'APPOINTMENT_CONFLICT'],
  carRequests: ['NEW_CAR_REQUEST', 'NEW_CAR_REQUEST_RESPONSE', 'CAR_REQUEST_STATUS'],
  system: [
    'SYSTEM',
    'SYSTEM_ALERT',
    'SYSTEM_ANNOUNCEMENT',
    'FAVORITE_PRICE_DROP',
    'LISTING_STATUS',
    'VERIFICATION',
    'NEW_DEALER',
    'NEW_SHOWROOM',
    'NEW_VEHICLE_SUBMISSION',
    'NEW_REPORT',
    'CRITICAL_REPORT',
    'REPORT_UPDATE',
  ],
};

/** Every notification a client reads is already scoped to profile_id = auth.uid() by RLS (notifications_select_own) -- the .eq() below is belt-and-suspenders for a correct query plan, not the security boundary. */
export async function listNotifications(
  profileId: string,
  category: NotificationCategory,
): Promise<Notification[]> {
  let query = supabase.from('notifications').select('*').eq('profile_id', profileId);
  if (category !== 'all') query = query.in('type', CATEGORY_TYPES[category]);

  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  if (error) throw toAppError(error);
  return data ?? [];
}

<<<<<<< HEAD
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId);

  if (error) throw toAppError(error);
}

export async function markAllNotificationsAsRead(profileId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('profile_id', profileId)
    .eq('is_read', false);

  if (error) throw toAppError(error);
}

export async function getUnreadNotificationCount(profileId: string): Promise<number> {
  const { count, error } = await supabase
=======
/**
 * The one query the header bell badge and the Notification Center share
 * (mirrors admin's own getUnreadCount()) -- a single cheap head-count, never
 * a separate query per screen. `includedTypes` narrows this to the types the
 * customer hasn't muted via notificationPreferencesStore (omit for an
 * unfiltered count -- a positive `.in()` allow-list, not a `.not(...'in'...)`
 * exclusion, to reuse the exact filter shape listNotifications() already
 * relies on).
 */
export async function getUnreadCount(
  profileId: string,
  includedTypes?: NotificationTypeEnum[],
): Promise<number> {
  let query = supabase
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('profile_id', profileId)
    .eq('is_read', false);
<<<<<<< HEAD

  if (error) throw toAppError(error);
  return count ?? 0;
}
=======
  if (includedTypes) query = query.in('type', includedTypes);

  const { count, error } = await query;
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
export async function markAllNotificationsRead(profileId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('profile_id', profileId)
    .eq('is_read', false);
  if (error) throw toAppError(error);
}

export type NotificationDestination =
  | { pathname: '/conversations/[id]'; params: { id: string } }
  | { pathname: '/requests/[id]'; params: { id: string } }
  | { pathname: '/requests' }
  | { pathname: '/car-requests/[id]'; params: { id: string } }
  | { pathname: '/car-requests' }
  | { pathname: '/appointments/[id]'; params: { id: string } }
  | { pathname: '/appointments' }
  | { pathname: '/cars/[id]'; params: { id: string } };

/**
 * Deep-links a notification into an existing screen -- bare (role-group-free)
 * pathnames so this resolves correctly whichever of (customer)/(dealer) is
 * the active navigator, exactly like admin's own getNotificationDestination()
 * resolves within whichever Electron route is active. Returns null for types
 * with no dedicated screen to land on yet (a plain SYSTEM/announcement
 * notification, or an admin-moderation type this role's app has no screen
 * for) -- those just get marked read in place.
 */
export function getNotificationDestination(
  notification: Notification,
): NotificationDestination | null {
  const data = (notification.data ?? {}) as Record<string, unknown>;
  const conversationId = typeof data.conversation_id === 'string' ? data.conversation_id : null;
  const requestId = typeof data.request_id === 'string' ? data.request_id : null;
  const carId = typeof data.car_id === 'string' ? data.car_id : null;
  const appointmentId = typeof data.appointment_id === 'string' ? data.appointment_id : null;

  switch (notification.type) {
    case 'MESSAGE':
      return conversationId
        ? { pathname: '/conversations/[id]', params: { id: conversationId } }
        : null;
    case 'APPOINTMENT':
    case 'APPOINTMENT_CONFLICT':
      return appointmentId
        ? { pathname: '/appointments/[id]', params: { id: appointmentId } }
        : { pathname: '/appointments' };
    case 'NEW_CAR_REQUEST_RESPONSE':
      return requestId
        ? { pathname: '/requests/[id]', params: { id: requestId } }
        : { pathname: '/requests' };
    // CAR_REQUEST_STATUS is only ever sent to a matched showroom's staff/owner
    // (on_car_request_status_change(), 20260816092000_car_requests.sql), never
    // to the requesting customer -- it belongs with NEW_CAR_REQUEST's dealer
    // route, not NEW_CAR_REQUEST_RESPONSE's customer one.
    case 'CAR_REQUEST_STATUS':
    case 'NEW_CAR_REQUEST':
      return requestId
        ? { pathname: '/car-requests/[id]', params: { id: requestId } }
        : { pathname: '/car-requests' };
    case 'LISTING_STATUS':
    case 'FAVORITE_PRICE_DROP':
      return carId ? { pathname: '/cars/[id]', params: { id: carId } } : null;
    default:
      return null;
  }
}

/**
 * One subscription for the whole session (mounted once per role's root
 * layout, not per-screen) -- the same "avoid a query/subscription per page"
 * principle as getUnreadCount() itself, and the admin app's own
 * subscribeToOwnNotifications(). Deliberately global unlike
 * subscribeToConversationMessages() (scoped to one open thread): a
 * notification can arrive while the user is anywhere in the app, not just
 * while looking at the Notification Center.
 */
export function subscribeToOwnNotifications(
  profileId: string,
  onInsert: (payload: unknown) => void,
) {
  const channel = supabase
    .channel(`notifications:${profileId}`)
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
