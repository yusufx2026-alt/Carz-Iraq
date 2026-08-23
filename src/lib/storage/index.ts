import { decode } from 'base64-arraybuffer';
import { File } from 'expo-file-system';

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

const IMAGE_MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Every image bucket restricts allowed_mime_types to exactly
 * image/jpeg|png|webp (see 20260816091100_storage.sql /
 * 20260816092400_car_request_images.sql). expo-image-picker's own
 * asset.mimeType is not reliable enough to pass straight through as the
 * upload Content-Type -- on Android, `allowsMultipleSelection: true` in
 * particular can report a generic/incorrect value (observed:
 * "application/octet-stream"), which the bucket then rejects outright,
 * surfacing as a StorageApiError with no indication of the real cause.
 * Deriving the Content-Type from the file extension we already computed for
 * the storage path sidesteps that unreliability entirely.
 */
export function resolveImageContentType(extension: string): string {
  return IMAGE_MIME_TYPES_BY_EXTENSION[extension.toLowerCase()] ?? 'image/jpeg';
}

/**
 * Uploads a locally-picked file (e.g. an expo-image-picker asset) to a
 * Supabase Storage bucket. Reads the file as base64 via expo-file-system and
 * decodes it to an ArrayBuffer -- fetch(uri).arrayBuffer() silently returns
 * a near-empty buffer for some Android content:// URIs instead of throwing,
 * which was uploading valid-looking-but-corrupt (a few bytes) files. Reading
 * through expo-file-system's File class (which understands content:// URIs
 * natively) and decoding base64 is Supabase's own documented approach for
 * Expo/React Native.
 */
export async function uploadImageAsset(
  bucket: StorageBucket,
  path: string,
  uri: string,
  contentType: string,
  options?: { upsert?: boolean },
): Promise<void> {
  const base64 = await new File(uri).base64();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, decode(base64), { contentType, upsert: options?.upsert ?? false });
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
