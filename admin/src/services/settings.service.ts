import type { Json } from '@/types/database.types';
import type {
  DecodedSettings,
  PlatformSetting,
  SettingKey,
  SettingUpdateInput,
  SettingUpdateResult,
} from '@/types/settings';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

// Every mutation here is a thin wrapper around update_platform_settings()/
// reset_platform_settings() (SECURITY DEFINER RPCs from
// 20260816092200_platform_settings.sql) -- both independently re-check
// SUPER_ADMIN internally, so a rejected call surfaces as a normal thrown
// AppError, never a silent no-op. A stale expected_version surfaces as
// AppError('CONFLICT_ERROR', ...) specifically (see utils/errors.ts), so the
// settings UI can show "another administrator changed this" rather than a
// generic validation message.
//
// Reads go straight to the table: SELECT is world-open RLS
// (platform_settings_select_all, since no row here is ever a secret), and
// the table has no insert/update/delete RLS policy for any client role --
// every write must go through the two RPCs below.

/** Every settings row, raw and undecoded (still carries version/description/setting_type/allowed_values, which the settings UI needs for optimistic-concurrency saves and field rendering). */
export async function getPlatformSettings(): Promise<PlatformSetting[]> {
  const { data, error } = await supabase.from('platform_settings').select('*').order('key');
  if (error) throw toAppError(error);
  return data ?? [];
}

const EMPTY_CATEGORY = {} as Record<string, Json>;

/** Groups a raw row list by category and strips each key's category prefix, for convenient read-only value access (e.g. `decodeSettings(rows).marketplace.enabled`). Field-level typing is asserted at this one boundary, the same way callAnalyticsRpc<T>() asserts its RPC's jsonb return shape. */
export function decodeSettings(rows: PlatformSetting[]): DecodedSettings {
  const buckets: Record<string, Record<string, Json>> = {
    general: { ...EMPTY_CATEGORY },
    marketplace: { ...EMPTY_CATEGORY },
    vehicles: { ...EMPTY_CATEGORY },
    dealers: { ...EMPTY_CATEGORY },
    showrooms: { ...EMPTY_CATEGORY },
    appointments: { ...EMPTY_CATEGORY },
    car_requests: { ...EMPTY_CATEGORY },
    notifications: { ...EMPTY_CATEGORY },
    localization: { ...EMPTY_CATEGORY },
    security: { ...EMPTY_CATEGORY },
  };

  for (const row of rows) {
    const dot = row.key.indexOf('.');
    const category = row.key.slice(0, dot);
    const field = row.key.slice(dot + 1);
    if (category in buckets) buckets[category]![field] = row.value;
  }

  return buckets as unknown as DecodedSettings;
}

/**
 * Grouped, all-or-nothing save (Prompt 25 §34/§35): every changed setting in
 * a category is sent as one array in one RPC call, which applies them inside
 * a single transaction -- a validation or concurrency failure on any item
 * rolls back the whole batch, never a partial save.
 */
export async function updatePlatformSettings(
  updates: SettingUpdateInput[],
): Promise<SettingUpdateResult[]> {
  const { data, error } = await supabase.rpc('update_platform_settings', {
    // SettingUpdateInput has no index signature, so it needs an explicit
    // bridge to Json even though every field is structurally Json-shaped.
    updates: updates as unknown as Json,
  });
  if (error) throw toAppError(error);
  return (data as SettingUpdateResult[] | null) ?? [];
}

/** Reset to Default (Prompt 25 §41) -- also audited (setting.reset), same as a normal update. */
export async function resetPlatformSettings(keys: SettingKey[]): Promise<SettingUpdateResult[]> {
  const { data, error } = await supabase.rpc('reset_platform_settings', { keys });
  if (error) throw toAppError(error);
  return (data as SettingUpdateResult[] | null) ?? [];
}

/**
 * Broadcasts to every open Admin session, not scoped to the caller (unlike
 * subscribeToOwnNotifications) -- Prompt 25 §36: a setting changed by one
 * Super Admin must invalidate every other session's cached settings, not
 * just the one that made the change. Only UPDATE ever fires: settings rows
 * are seeded once by migration and never inserted/deleted at runtime.
 */
export function subscribeToPlatformSettings(onChange: () => void) {
  const channel = supabase
    .channel('admin-platform-settings')
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'platform_settings' },
      onChange,
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
