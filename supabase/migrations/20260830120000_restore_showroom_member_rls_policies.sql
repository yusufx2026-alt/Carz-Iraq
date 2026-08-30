-- ==============================================================================
-- CARZ IRAQ MIGRATION: Restore RLS policies dropped by the showroom_staff
-- removal (root cause of "You don't have permission to do that" on dealer
-- application submit, and silently broken dealer/car-request access more
-- broadly)
-- ==============================================================================
-- 20260816092500_remove_appointments_and_staff.sql ran `DROP TABLE
-- public.showroom_staff CASCADE`. public.is_showroom_member() and
-- public.manages_showroom() (LANGUAGE SQL, defined in
-- 20260816090900_rls_helpers.sql) both queried showroom_staff directly, so
-- Postgres recorded a dependency on it at CREATE FUNCTION time (this is
-- specific to LANGUAGE SQL functions -- their bodies are parsed and their
-- object references tracked in pg_depend; LANGUAGE PLPGSQL bodies are opaque
-- text and are NOT tracked this way, which is why the sibling bug in
-- run_car_request_matching() -- fixed by 20260823130000_fix_car_request_
-- matching.sql -- only surfaced at runtime instead of at DROP time).
--
-- That CASCADE therefore dropped is_showroom_member(), manages_showroom(),
-- and public.can_manage_car_media() (which calls is_showroom_member() and so
-- depended on it transitively) -- and, critically, every RLS POLICY whose
-- USING/WITH CHECK expression called any of those three functions, since
-- policies depend on the functions they invoke the same way.
--
-- 20260816092700_remove_staff_roles_cleanup.sql re-created
-- is_showroom_member() and manages_showroom() (without the showroom_staff
-- query) but never re-created can_manage_car_media() or any of the policies
-- that were cascade-dropped alongside the functions. With RLS enabled and no
-- policy for an operation, Postgres denies it outright (42501 /
-- "permission denied"), which is exactly the error the dealer app surfaces
-- as "You don't have permission to do that." -- e.g. showrooms_update was
-- gone, so the DRAFT -> PENDING_REVIEW submit step in
-- submitDealerApplication() (src/services/dealerApplication.service.ts) was
-- unconditionally rejected for every dealer, not just this user.
--
-- This migration re-creates public.can_manage_car_media() and every policy
-- that depended on is_showroom_member()/manages_showroom(), verbatim from
-- 20260816091000_rls_policies.sql / 20260816091100_storage.sql /
-- 20260816092000_car_requests.sql, against tables that still exist today.
-- (dealers_select's own conversations/appointments sub-clauses and the
-- showroom_staff_* / conversations_* / messages_* / appointments_* policies
-- are intentionally NOT restored -- those tables were deliberately dropped by
-- later migrations and profiles_select was already fixed correctly by
-- 20260816092700.)
-- ==============================================================================

-- ----------------------------------------------------------------------------
-- Re-create can_manage_car_media(), cascade-dropped via its dependency on
-- is_showroom_member().
-- ----------------------------------------------------------------------------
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
-- dealers
-- ----------------------------------------------------------------------------
drop policy if exists "dealers_select" on public.dealers;
create policy "dealers_select"
  on public.dealers for select
  to authenticated
  using (
    owner_id = auth.uid()
    or public.is_admin()
    or verification_status = 'APPROVED'
    or exists (
      select 1 from public.showrooms s
      where s.dealer_id = dealers.id and public.is_showroom_member(s.id)
    )
  );

-- ----------------------------------------------------------------------------
-- showrooms
-- ----------------------------------------------------------------------------
-- NOTE: also fixes a separate, previously-undiagnosed bug found while
-- verifying this restoration against production directly: is_showroom_member(id)
-- self-joins back into showrooms for the row with that exact id. For a
-- brand-new showroom (a dealer's very first one), that row isn't visible to
-- its own self-join yet at the point supabase-js's `.insert().select()`
-- evaluates this SELECT policy against the RETURNING output (a plain insert
-- with no .select() doesn't hit this at all -- only RETURNING does), so
-- is_showroom_member(id) evaluates false and the whole insert is rejected
-- with 42501, even though the INSERT's own WITH CHECK (owns_dealer()) already
-- passed. owns_dealer(dealer_id) has no such bootstrap problem -- it reads
-- dealer_id directly off the row being inserted and looks up the (already
-- existing) parent dealers row, not showrooms itself -- so adding it here
-- fixes every dealer's first-showroom submission. (owns_dealer(), not a raw
-- `exists (select 1 from dealers ...)`, specifically because inlining the
-- raw subquery re-enters dealers_select's own RLS, which itself queries
-- showrooms -- 42P17 infinite recursion; owns_dealer() is SECURITY DEFINER
-- and bypasses that.)
drop policy if exists "showrooms_select" on public.showrooms;
create policy "showrooms_select"
  on public.showrooms for select
  to anon, authenticated
  using (
    status = 'APPROVED'
    or (auth.uid() is not null and (
      public.owns_dealer(dealer_id) or public.is_showroom_member(id) or public.is_admin()
    ))
  );

drop policy if exists "showrooms_update" on public.showrooms;
create policy "showrooms_update"
  on public.showrooms for update
  to authenticated
  using (public.manages_showroom(id) or public.is_admin())
  with check (public.manages_showroom(id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- showroom_branches
-- ----------------------------------------------------------------------------
drop policy if exists "showroom_branches_select" on public.showroom_branches;
create policy "showroom_branches_select"
  on public.showroom_branches for select
  to anon, authenticated
  using (
    (is_active and exists (
      select 1 from public.showrooms s where s.id = showroom_branches.showroom_id and s.status = 'APPROVED'
    ))
    or (auth.uid() is not null and (public.is_showroom_member(showroom_id) or public.is_admin()))
  );

drop policy if exists "showroom_branches_insert" on public.showroom_branches;
create policy "showroom_branches_insert"
  on public.showroom_branches for insert
  to authenticated
  with check (public.manages_showroom(showroom_id) or public.is_admin());

drop policy if exists "showroom_branches_update" on public.showroom_branches;
create policy "showroom_branches_update"
  on public.showroom_branches for update
  to authenticated
  using (public.manages_showroom(showroom_id) or public.is_admin())
  with check (public.manages_showroom(showroom_id) or public.is_admin());

drop policy if exists "showroom_branches_delete" on public.showroom_branches;
create policy "showroom_branches_delete"
  on public.showroom_branches for delete
  to authenticated
  using (public.manages_showroom(showroom_id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- cars
-- ----------------------------------------------------------------------------
drop policy if exists "cars_select" on public.cars;
create policy "cars_select"
  on public.cars for select
  to anon, authenticated
  using (
    status in ('PUBLISHED', 'RESERVED', 'SOLD')
    or (auth.uid() is not null and (public.is_showroom_member(showroom_id) or public.is_admin()))
  );

drop policy if exists "cars_insert" on public.cars;
create policy "cars_insert"
  on public.cars for insert
  to authenticated
  with check (
    public.is_showroom_member(showroom_id)
    and created_by = auth.uid()
    and (status = 'DRAFT' or public.is_admin())
  );

drop policy if exists "cars_update" on public.cars;
create policy "cars_update"
  on public.cars for update
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin())
  with check (public.is_showroom_member(showroom_id) or public.is_admin());

drop policy if exists "cars_delete" on public.cars;
create policy "cars_delete"
  on public.cars for delete
  to authenticated
  using (
    (public.is_showroom_member(showroom_id) and status = 'DRAFT')
    or public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- car_images / car_videos / car_feature_assignments
-- ----------------------------------------------------------------------------
drop policy if exists "car_images_select" on public.car_images;
create policy "car_images_select"
  on public.car_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.cars c
      where c.id = car_images.car_id
        and (
          c.status in ('PUBLISHED', 'RESERVED', 'SOLD')
          or (auth.uid() is not null and (public.is_showroom_member(c.showroom_id) or public.is_admin()))
        )
    )
  );

drop policy if exists "car_images_write" on public.car_images;
create policy "car_images_write"
  on public.car_images for all
  to authenticated
  using (exists (
    select 1 from public.cars c
    where c.id = car_images.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ))
  with check (exists (
    select 1 from public.cars c
    where c.id = car_images.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ));

drop policy if exists "car_videos_select" on public.car_videos;
create policy "car_videos_select"
  on public.car_videos for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.cars c
      where c.id = car_videos.car_id
        and (
          c.status in ('PUBLISHED', 'RESERVED', 'SOLD')
          or (auth.uid() is not null and (public.is_showroom_member(c.showroom_id) or public.is_admin()))
        )
    )
  );

drop policy if exists "car_videos_write" on public.car_videos;
create policy "car_videos_write"
  on public.car_videos for all
  to authenticated
  using (exists (
    select 1 from public.cars c
    where c.id = car_videos.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ))
  with check (exists (
    select 1 from public.cars c
    where c.id = car_videos.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ));

drop policy if exists "car_feature_assignments_select" on public.car_feature_assignments;
create policy "car_feature_assignments_select"
  on public.car_feature_assignments for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.cars c
      where c.id = car_feature_assignments.car_id
        and (
          c.status in ('PUBLISHED', 'RESERVED', 'SOLD')
          or (auth.uid() is not null and (public.is_showroom_member(c.showroom_id) or public.is_admin()))
        )
    )
  );

drop policy if exists "car_feature_assignments_write" on public.car_feature_assignments;
create policy "car_feature_assignments_write"
  on public.car_feature_assignments for all
  to authenticated
  using (exists (
    select 1 from public.cars c
    where c.id = car_feature_assignments.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ))
  with check (exists (
    select 1 from public.cars c
    where c.id = car_feature_assignments.car_id and (public.is_showroom_member(c.showroom_id) or public.is_admin())
  ));

-- ----------------------------------------------------------------------------
-- car_request_matches / car_requests / car_request_responses
-- ----------------------------------------------------------------------------
drop policy if exists "car_request_matches_select" on public.car_request_matches;
create policy "car_request_matches_select"
  on public.car_request_matches for select
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin());

drop policy if exists "car_requests_select" on public.car_requests;
create policy "car_requests_select"
  on public.car_requests for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.car_request_matches m
      where m.request_id = car_requests.id and public.is_showroom_member(m.showroom_id)
    )
  );

drop policy if exists "car_request_responses_select" on public.car_request_responses;
create policy "car_request_responses_select"
  on public.car_request_responses for select
  to authenticated
  using (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  );

drop policy if exists "car_request_responses_insert" on public.car_request_responses;
create policy "car_request_responses_insert"
  on public.car_request_responses for insert
  to authenticated
  with check (
    public.is_showroom_member(showroom_id)
    and dealer_id = (select dealer_id from public.showrooms where id = showroom_id)
    and exists (select 1 from public.showrooms sr where sr.id = showroom_id and sr.status = 'APPROVED')
    and exists (
      select 1 from public.cars c
      where c.id = vehicle_id and c.showroom_id = car_request_responses.showroom_id and c.status = 'PUBLISHED'
    )
    and exists (
      select 1 from public.car_request_matches m
      where m.request_id = car_request_responses.request_id and m.showroom_id = car_request_responses.showroom_id
    )
  );

drop policy if exists "car_request_responses_update" on public.car_request_responses;
create policy "car_request_responses_update"
  on public.car_request_responses for update
  to authenticated
  using (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  )
  with check (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- storage.objects: showroom-images / car-images / car-videos member policies
-- (cascade-dropped via can_manage_car_media()/is_showroom_member())
-- ----------------------------------------------------------------------------
drop policy if exists "showroom_images_member_insert" on storage.objects;
create policy "showroom_images_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "showroom_images_member_update" on storage.objects;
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

drop policy if exists "showroom_images_member_delete" on storage.objects;
create policy "showroom_images_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'showroom-images'
    and public.is_showroom_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "car_images_member_insert" on storage.objects;
create policy "car_images_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "car_images_member_update" on storage.objects;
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

drop policy if exists "car_images_member_delete" on storage.objects;
create policy "car_images_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'car-images'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "car_videos_member_insert" on storage.objects;
create policy "car_videos_member_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "car_videos_member_update" on storage.objects;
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

drop policy if exists "car_videos_member_delete" on storage.objects;
create policy "car_videos_member_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'car-videos'
    and public.can_manage_car_media(((storage.foldername(name))[1])::uuid)
  );
