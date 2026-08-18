-- ============================================================================
-- Carz Iraq — Storage buckets & policies
-- ============================================================================
-- Path convention for every bucket below is "{owning_id}/{filename}", where
-- owning_id is a profile/showroom/car id. Policies check ownership by
-- inspecting that first path segment via storage.foldername(name), so we
-- never need a separate DB table just to track "who uploaded this file".
-- All buckets are public-READ: avatars, showroom branding, and listing media
-- are meant to be viewed by anyone browsing the marketplace (signed URLs
-- would add no real privacy here, only friction). Writes are always scoped.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('showroom-images', 'showroom-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('car-images', 'car-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('car-videos', 'car-videos', true, 104857600, array['video/mp4', 'video/quicktime'])
on conflict (id) do nothing;

-- Hosted Supabase already enables RLS on storage.objects by default and
-- doesn't grant table ownership to the migrating role, so this statement
-- would fail there with "must be owner of table objects" even though the
-- desired state already holds; self-hosted Postgres needs it explicitly.
-- Guarded so the same migration file works unmodified in both cases.
do $$
begin
  alter table storage.objects enable row level security;
exception
  when insufficient_privilege then null;
end;
$$;

-- Resolves a car-images/car-videos path's leading {car_id} segment back to
-- "does the caller manage the showroom this car belongs to". Storage-specific,
-- so it lives here rather than in the general RLS helpers migration.
create or replace function public.can_manage_car_media(check_car_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.cars c
    where c.id = check_car_id and public.is_showroom_member(c.showroom_id)
  );
$$;

-- ----------------------------------------------------------------------------
-- avatars: {profile_id}/{filename}
-- ----------------------------------------------------------------------------
create policy "avatars_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_owner_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------------
-- showroom-images: {showroom_id}/{filename}
-- ----------------------------------------------------------------------------
create policy "showroom_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'showroom-images');

create policy "showroom_images_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  );

create policy "showroom_images_member_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  );

create policy "showroom_images_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  );

-- ----------------------------------------------------------------------------
-- car-images / car-videos: {car_id}/{filename}
-- ----------------------------------------------------------------------------
create policy "car_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'car-images');

create policy "car_images_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

create policy "car_images_member_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

create policy "car_images_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

create policy "car_videos_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'car-videos');

create policy "car_videos_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

create policy "car_videos_member_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

create policy "car_videos_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );
