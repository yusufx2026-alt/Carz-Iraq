import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/profile';
import { toAppError } from '@/utils/errors';

/**
 * Thin wrapper around Supabase Auth/DB calls -- the only layer allowed to
 * import `supabase` directly for auth concerns. No signUp() here: unlike
 * the mobile app, there is no self-registration flow for the Admin desktop
 * app (docs/ARCHITECTURE.md / Prompt 05's "Super Admin Creation" -- admin
 * accounts are provisioned directly against the database, never through a
 * public form).
 */

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw toAppError(error);
  return data.session;
}

export async function signInWithPassword(email: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toAppError(error);
  if (!data.session) throw toAppError(new Error('Sign-in did not return a session.'));
  return data.session;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw toAppError(error);
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw toAppError(error);
}

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw toAppError(error);
  return data;
}
