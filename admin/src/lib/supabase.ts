import { createClient } from '@supabase/supabase-js';

import { env } from '@/config/env';
import type { Database } from '@/types/database.types';

import { secureStorageAdapter } from './secureStorageAdapter';

/**
 * The single Supabase client for the Admin app -- every Supabase call goes
 * through this instance (services/*.service.ts), never a locally-created
 * client. Same anon-key-only, RLS-is-the-boundary trust model as the mobile
 * app (docs/ARCHITECTURE.md's "Two-client backend architecture"): this
 * client is authorized purely by which authenticated user's JWT it carries,
 * exactly like the mobile app, not by any elevated desktop-only credential.
 */
export const supabase = createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
  auth: {
    storage: secureStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
