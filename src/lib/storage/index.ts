import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

export type StorageBucket =
  'avatars' | 'showroom-images' | 'car-images' | 'car-videos' | 'car-request-images';

/**
 * Every media table stores a bucket-relative `storage_path`, not a full URL
 * (see supabase/migrations/20260816091100_storage.sql) -- resolve it to a
 * displayable URL at read time instead of baking a CDN domain into the DB.
 * All of our buckets are public, so this is a plain (unsigned) URL.
 */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Upload path convention shared by every bucket: "{owningId}/{filename}" -- see storage RLS policies. */
export function buildStoragePath(owningId: string, filename: string): string {
  return `${owningId}/${filename}`;
}

/** A short, collision-resistant filename -- no extra uuid dependency needed for this. */
export function buildUniqueFilename(extension: string): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
}

/**
 * Uploads a locally-picked file (e.g. an expo-image-picker asset) to a
 * Supabase Storage bucket. Reads the file as an ArrayBuffer rather than a
 * Blob -- React Native's fetch()-produced Blob has a long history of not
 * being recognized correctly by the Supabase JS client's upload internals,
 * while ArrayBuffer is unambiguous and is Supabase's own documented approach
 * for Expo/React Native.
 */
export async function uploadImageAsset(
  bucket: StorageBucket,
  path: string,
  uri: string,
  contentType: string,
  options?: { upsert?: boolean },
): Promise<void> {
  const arrayBuffer = await fetch(uri).then((response) => response.arrayBuffer());
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, arrayBuffer, { contentType, upsert: options?.upsert ?? false });
  if (error) throw toAppError(error);
}

export async function deleteStorageObject(bucket: StorageBucket, path: string): Promise<void> {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw toAppError(error);
}

/** profiles.avatar_url is a storage path like every other "_url" column in this schema, not a full URL -- resolves it, or passes through null/undefined unresolved. */
export function getAvatarUrl(path: string | null | undefined): string | null {
  return path ? getPublicUrl('avatars', path) : null;
}
