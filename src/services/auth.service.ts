import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Profile, ProfileUpdate } from '@/types/profile';
import { toAppError } from '@/utils/errors';

/**
 * Thin wrapper around Supabase Auth/DB calls -- the only layer allowed to
 * import `supabase` directly for auth concerns. Hooks in features/auth/
 * call these instead of touching the client themselves, so the data-access
 * layer stays swappable/testable independently of React.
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

export async function signUp(params: {
  email: string;
  password: string;
  fullName: string;
  accountType: 'CUSTOMER' | 'DEALER_OWNER';
}): Promise<Session | null> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: { full_name: params.fullName, role: params.accountType },
    },
  });
  if (error) throw toAppError(error);
  // Session is null here when email confirmation is required -- the caller
  // routes to (auth)/verify-email rather than treating this as a failure.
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

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw toAppError(error);
}

export async function resendVerificationEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw toAppError(error);
}

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw toAppError(error);
  return data;
}

export async function updateProfile(userId: string, updates: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}
