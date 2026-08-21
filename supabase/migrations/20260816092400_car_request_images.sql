-- ============================================================================
-- Carz Iraq — Car request reference images (Prompt 31 Phase F)
-- ============================================================================
-- Reverses the deliberate exclusion recorded in docs/ARCHITECTURE.md §17
-- ("Car request reference image"): that note gave two reasons -- the spec
-- framed it as conditional, and no expo-image-picker dependency or private
-- upload path existed anywhere in the app yet. Neither holds any longer: the
-- new spec asks for it explicitly, and expo-image-picker is now a real
-- dependency (see package.json).
--
-- A customer may optionally attach a handful of "looking for something like
-- this" example photos when submitting a request. These are illustrative
-- only and never edited after the request is created -- there is no edit-
-- request flow, only create/view/cancel/close -- so a plain array column is
-- the right shape here, not a dedicated table with car_images/car_videos'
-- own position/is_cover machinery, which exists to support reordering and a
-- primary-image concept that a handful of immutable reference photos has no
-- use for.
-- ============================================================================

alter table public.car_requests
  add column reference_image_urls text[] not null default '{}'::text[];

comment on column public.car_requests.reference_image_urls is
  'Paths within the car-request-images storage bucket, not full URLs -- resolved to URLs at read time, same convention as car_images.storage_path (see 20260816090500_cars.sql). Optional and illustrative only; never reordered or replaced after the request is created.';

alter table public.car_requests
  add constraint car_requests_reference_images_limit
  check (array_length(reference_image_urls, 1) is null or array_length(reference_image_urls, 1) <= 5);

-- ----------------------------------------------------------------------------
-- car-request-images: {customer_id}/{filename} -- not request-id-prefixed,
-- since images are picked and uploaded from the create-request wizard before
-- the request row exists; the resulting paths are only attached to a row at
-- final submit. Same public-read + owner-scoped-write shape as every other
-- bucket in 20260816091100_storage.sql (storage.objects already has RLS
-- enabled by that migration), and ownership is a direct auth.uid() folder
-- match -- exactly avatars' pattern, not car-images'/showroom-images'
-- can_manage_car_media()/is_showroom_member() indirection -- because the
-- owning id here is the uploading customer's own profile id, not a
-- showroom-managed resource. No update policy: unlike avatars (one avatar
-- "slot" a user replaces in place), each reference image is a distinct file
-- picked once, so there is no replace-in-place case to support -- a customer
-- who wants a different photo removes it (delete) and picks another
-- (insert).
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-request-images', 'car-request-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "car_request_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'car-request-images');

create policy "car_request_images_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'car-request-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "car_request_images_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'car-request-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
