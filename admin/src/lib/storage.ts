import { supabase } from '@/lib/supabase';

export type StorageBucket = 'avatars' | 'showroom-images' | 'car-images' | 'car-videos';

/**
 * Every media table stores a bucket-relative `storage_path`, not a full URL
 * (see supabase/migrations/20260816091100_storage.sql) -- resolve it to a
 * displayable URL at read time. All buckets are public, so this is a plain
 * (unsigned) URL. Same helper as the mobile app's src/lib/storage/index.ts.
 */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
