/**
 * Supabase Auth's storage adapter, backed by electron/main.ts's safeStorage
 * IPC handlers (OS keychain encryption) via the narrow bridge exposed in
 * electron/preload.ts -- the desktop equivalent of the mobile app's
 * LargeSecureStore (src/lib/supabase/secure-store.ts), which uses
 * expo-secure-store for the same reason: an Electron renderer's
 * localStorage is plain, unencrypted disk storage, not an acceptable place
 * to keep a refresh token for a privileged admin account.
 */
export const secureStorageAdapter = {
  getItem: (key: string): Promise<string | null> => window.carzIraqAdmin.secureStorage.getItem(key),
  setItem: (key: string, value: string): Promise<void> =>
    window.carzIraqAdmin.secureStorage.setItem(key, value),
  removeItem: (key: string): Promise<void> => window.carzIraqAdmin.secureStorage.removeItem(key),
};
