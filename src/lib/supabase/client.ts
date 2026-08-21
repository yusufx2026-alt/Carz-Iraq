import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import 'react-native-url-polyfill/auto';

import { env } from '@/config/env';
import type { Database } from '@/types/database.types';

import { LargeSecureStore } from './secure-store';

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
