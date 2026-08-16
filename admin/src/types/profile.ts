import type { User } from '@supabase/supabase-js';

import type { Database } from './database.types';

/** The Supabase Auth user (credentials/session identity). */
export type AuthUser = User;

/** The app-facing profile row (role, name, avatar, preferences, status). */
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type Role = Database['public']['Tables']['roles']['Row'];
