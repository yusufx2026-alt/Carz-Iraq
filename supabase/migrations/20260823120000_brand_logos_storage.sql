-- Storage bucket for brand logos, managed from the admin dashboard's new
-- Brands page. brands/models/car_variants/car_features already have full
-- admin CRUD via RLS (see 20260816091000_rls_policies.sql's
-- "brands_admin_write" policy, using is_admin()) -- only the storage side is
-- new here. No allowed_mime_types restriction, matching the hero-carousel
-- bucket's own convention, so SVG logos upload with no extra config.
insert into storage.buckets (id, name, public)
values ('brand-logos', 'brand-logos', true)
on conflict (id) do nothing;

drop policy if exists "Public can read brand logos" on storage.objects;
create policy "Public can read brand logos"
  on storage.objects for select
  using (bucket_id = 'brand-logos');

drop policy if exists "Admins can upload brand logos" on storage.objects;
create policy "Admins can upload brand logos"
  on storage.objects for insert
  with check (bucket_id = 'brand-logos' and public.is_admin());

drop policy if exists "Admins can update brand logos" on storage.objects;
create policy "Admins can update brand logos"
  on storage.objects for update
  using (bucket_id = 'brand-logos' and public.is_admin());

drop policy if exists "Admins can delete brand logos" on storage.objects;
create policy "Admins can delete brand logos"
  on storage.objects for delete
  using (bucket_id = 'brand-logos' and public.is_admin());
