import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { buildStoragePath, resolveImageContentType, uploadImageAsset } from '@/lib/storage';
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
  accountType: 'CUSTOMER' | 'DEALER';
}): Promise<Session | null> {
  // handle_new_user() (see supabase/migrations/20260816092700_remove_staff_roles_cleanup.sql)
  // expects 'DEALER' instead of 'DEALER_OWNER' after the staff roles were removed.
  // If we send an invalid role, the DB trigger falls back to CUSTOMER.
  const role = params.accountType === 'DEALER' ? 'DEALER_OWNER' : 'CUSTOMER';
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: { full_name: params.fullName, role },
      // Deep-links the confirmation email back into the app (at its normal
      // entry point) instead of stranding the user on a generic Supabase
      // hosted page -- app/index.tsx's own auth-state-driven redirect takes
      // it from there once the confirmed session lands.
      emailRedirectTo: Linking.createURL('/'),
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
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: Linking.createURL('reset-password'),
  });
  if (error) throw toAppError(error);
}

/** Exchanges the `code` from a tapped password-reset link for a real (recovery) session. */
export async function exchangeCodeForSession(code: string): Promise<Session> {
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw toAppError(error);
  return data.session;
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

/**
 * Always writes to the same fixed path ("{userId}/avatar", upserted) rather
 * than a fresh unique filename per upload -- an avatar is a single "current
 * photo" concept, unlike car-request reference images (a handful of
 * distinct, immutable attachments), so each re-upload should genuinely
 * replace the last one instead of leaving it orphaned in storage. No file
 * extension in the path: Storage serves the Content-Type set at upload
 * time regardless of the URL's own extension, so this stays correct however
 * many times the format changes across re-uploads.
 */
export async function uploadAvatar(
  userId: string,
  asset: { uri: string; mimeType?: string | null },
): Promise<string> {
  const path = buildStoragePath(userId, 'avatar');
  const extension = asset.mimeType?.split('/').pop() || 'jpg';
  await uploadImageAsset('avatars', path, asset.uri, resolveImageContentType(extension), {
    upsert: true,
  });
  return path;
}
