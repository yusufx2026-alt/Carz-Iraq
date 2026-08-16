import { supabase } from '@/lib/supabase';

export type StorageBucket = 'avatars' | 'showroom-images' | 'car-images' | 'car-videos';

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
