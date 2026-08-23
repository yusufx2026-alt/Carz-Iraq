import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import 'react-native-url-polyfill/auto';

import { env } from '@/config/env';
import type { Database } from '@/types/database.types';

import { LargeSecureStore } from './secure-store';

const REQUEST_TIMEOUT_MS = 15000;
// Storage uploads (reference/car/showroom images, avatars) legitimately take
// longer than a plain REST/RPC call -- a multi-MB photo over a mobile
// connection can easily exceed 15s, especially when several are uploaded in
// sequence. The shared 15s timeout below was aborting those mid-upload, and
// @supabase/storage-js wraps that abort into a StorageApiError, which reads
// to the user exactly like a real upload failure ("There was a problem
// uploading or loading a file") instead of the timeout it actually was.
const STORAGE_REQUEST_TIMEOUT_MS = 60000;

/**
 * Plain `fetch` has no timeout of its own -- a stalled connection (a flaky
 * mobile network, a server that accepts the connection but never responds)
 * leaves the request pending forever, which surfaces as a query stuck on its
 * loading skeleton with no way for the user to recover (matches the
 * getSession() hang this session already fixed with an explicit timeout in
 * useInitializeAuth.ts). Aborting after a fixed window turns that into a
 * normal, retryable error instead.
 */
function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const timeoutMs = url.includes('/storage/v1/') ? STORAGE_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timeoutId));
}

/**
 * The single Supabase client for the whole app -- every Supabase call goes
 * through this instance (services/*.service.ts), never a locally-created
 * client. Typed with Database so `.from('cars').select()` etc. are
 * autocompleted and type-checked against the real schema.
 */
export const supabase = createClient<Database>(
  env.EXPO_PUBLIC_SUPABASE_URL,
  env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      storage: new LargeSecureStore(),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      // PKCE (not the default 'implicit') so the password-reset deep link
      // carries the recovery code as a plain `?code=` query param instead of
      // a `#access_token=` URL fragment -- fragments are fragile to carry
      // through a native OS deep-link handoff, a query param isn't. The
      // code_verifier PKCE needs is persisted in `storage` above, so this
      // survives the app being fully closed between requesting the email
      // and tapping its link.
      flowType: 'pkce',
    },
    global: {
      fetch: fetchWithTimeout,
    },
  },
);

// Supabase's token auto-refresh runs on a timer; without pausing it in the
// background, a backgrounded app keeps waking up to hit the network for no
// visible benefit. This is the official Supabase-for-Expo recommendation.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
