-- ============================================================================
-- Carz Iraq — Row Level Security
-- ============================================================================
-- Every table gets RLS enabled; there is no "trust the client" table in this
-- schema. Policies below are grouped by table in the same order the tables
-- were created. See docs/DATABASE.md for the authorization matrix this
-- implements.

-- ----------------------------------------------------------------------------
-- roles
-- ----------------------------------------------------------------------------
alter table public.roles enable row level security;

create policy "roles_select_all"
  on public.roles for select
  to anon, authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "profiles_select"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or role in ('DEALER_OWNER', 'DEALER_STAFF')
    or exists (
      select 1 from public.conversations c
      where c.customer_id = profiles.id and public.is_showroom_member(c.showroom_id)
    )
    or exists (
      select 1 from public.appointments a
      where a.customer_id = profiles.id and public.is_showroom_member(a.showroom_id)
    )
  );

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- No insert/delete policy: rows are created only by handle_new_user() and
-- removed only via the auth.users cascade.

-- ----------------------------------------------------------------------------
-- dealers
-- ----------------------------------------------------------------------------
alter table public.dealers enable row level security;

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

create policy "dealers_insert_own"
  on public.dealers for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "dealers_update"
  on public.dealers for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- showrooms
-- ----------------------------------------------------------------------------
alter table public.showrooms enable row level security;

create policy "showrooms_select"
  on public.showrooms for select
  to anon, authenticated
  using (
    status = 'APPROVED'
    or (auth.uid() is not null and (public.is_showroom_member(id) or public.is_admin()))
  );

create policy "showrooms_insert"
  on public.showrooms for insert
  to authenticated
  with check (
    public.owns_dealer(dealer_id)
    and (status = 'DRAFT' or public.is_admin())
  );

create policy "showrooms_update"
  on public.showrooms for update
  to authenticated
  using (public.manages_showroom(id) or public.is_admin())
  with check (public.manages_showroom(id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- showroom_branches
-- ----------------------------------------------------------------------------
alter table public.showroom_branches enable row level security;

create policy "showroom_branches_select"
  on public.showroom_branches for select
  to anon, authenticated
  using (
    (is_active and exists (
      select 1 from public.showrooms s where s.id = showroom_branches.showroom_id and s.status = 'APPROVED'
    ))
    or (auth.uid() is not null and (public.is_showroom_member(showroom_id) or public.is_admin()))
  );

create policy "showroom_branches_insert"
  on public.showroom_branches for insert
  to authenticated
  with check (public.manages_showroom(showroom_id) or public.is_admin());

create policy "showroom_branches_update"
  on public.showroom_branches for update
  to authenticated
  using (public.manages_showroom(showroom_id) or public.is_admin())
  with check (public.manages_showroom(showroom_id) or public.is_admin());

create policy "showroom_branches_delete"
  on public.showroom_branches for delete
  to authenticated
  using (public.manages_showroom(showroom_id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- showroom_staff
-- ----------------------------------------------------------------------------
alter table public.showroom_staff enable row level security;

create policy "showroom_staff_select"
  on public.showroom_staff for select
  to authenticated
  using (profile_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());

create policy "showroom_staff_insert"
  on public.showroom_staff for insert
  to authenticated
  with check (public.manages_showroom(showroom_id) or public.is_admin());

create policy "showroom_staff_update"
  on public.showroom_staff for update
  to authenticated
  using (profile_id = auth.uid() or public.manages_showroom(showroom_id) or public.is_admin())
  with check (profile_id = auth.uid() or public.manages_showroom(showroom_id) or public.is_admin());

create policy "showroom_staff_delete"
  on public.showroom_staff for delete
  to authenticated
  using (public.manages_showroom(showroom_id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- catalog: brands, models, car_variants, car_features (admin-managed)
-- ----------------------------------------------------------------------------
alter table public.brands enable row level security;
alter table public.models enable row level security;
alter table public.car_variants enable row level security;
alter table public.car_features enable row level security;

create policy "brands_select_all" on public.brands for select to anon, authenticated using (true);
create policy "brands_admin_write" on public.brands for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "models_select_all" on public.models for select to anon, authenticated using (true);
create policy "models_admin_write" on public.models for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "car_variants_select_all" on public.car_variants for select to anon, authenticated using (true);
create policy "car_variants_admin_write" on public.car_variants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "car_features_select_all" on public.car_features for select to anon, authenticated using (true);
create policy "car_features_admin_write" on public.car_features for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- cars
-- ----------------------------------------------------------------------------
alter table public.cars enable row level security;

create policy "cars_select"
  on public.cars for select
  to anon, authenticated
  using (
    status in ('PUBLISHED', 'RESERVED', 'SOLD')
    or (auth.uid() is not null and (public.is_showroom_member(showroom_id) or public.is_admin()))
  );

create policy "cars_insert"
  on public.cars for insert
  to authenticated
  with check (
    public.is_showroom_member(showroom_id)
    and created_by = auth.uid()
    and (status = 'DRAFT' or public.is_admin())
  );

create policy "cars_update"
  on public.cars for update
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin())
  with check (public.is_showroom_member(showroom_id) or public.is_admin());

create policy "cars_delete"
  on public.cars for delete
  to authenticated
  using (
    (public.is_showroom_member(showroom_id) and status = 'DRAFT')
    or public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- car_images / car_videos / car_feature_assignments (follow parent car)
-- ----------------------------------------------------------------------------
alter table public.car_images enable row level security;
alter table public.car_videos enable row level security;
alter table public.car_feature_assignments enable row level security;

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
-- favorites / comparisons (fully self-owned)
-- ----------------------------------------------------------------------------
alter table public.favorites enable row level security;
alter table public.comparisons enable row level security;
alter table public.comparison_items enable row level security;

create policy "favorites_all_own"
  on public.favorites for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "comparisons_all_own"
  on public.comparisons for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- comparison_items has no profile_id of its own -- ownership is derived
-- through its parent comparison, same pattern as car_images -> cars.
create policy "comparison_items_all_own"
  on public.comparison_items for all
  to authenticated
  using (exists (
    select 1 from public.comparisons c where c.id = comparison_items.comparison_id and c.profile_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.comparisons c where c.id = comparison_items.comparison_id and c.profile_id = auth.uid()
  ));

-- ----------------------------------------------------------------------------
-- conversations / messages
-- ----------------------------------------------------------------------------
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "conversations_select"
  on public.conversations for select
  to authenticated
  using (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());

create policy "conversations_insert"
  on public.conversations for insert
  to authenticated
  with check (customer_id = auth.uid() or public.is_showroom_member(showroom_id));

create policy "conversations_update"
  on public.conversations for update
  to authenticated
  using (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin())
  with check (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());

create policy "messages_select"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.customer_id = auth.uid() or public.is_showroom_member(c.showroom_id) or public.is_admin())
    )
  );

create policy "messages_insert"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.customer_id = auth.uid() or public.is_showroom_member(c.showroom_id))
    )
  );

create policy "messages_update_read_state"
  on public.messages for update
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.customer_id = auth.uid() or public.is_showroom_member(c.showroom_id))
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.customer_id = auth.uid() or public.is_showroom_member(c.showroom_id))
    )
  );

-- ----------------------------------------------------------------------------
-- appointments
-- ----------------------------------------------------------------------------
alter table public.appointments enable row level security;

create policy "appointments_select"
  on public.appointments for select
  to authenticated
  using (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());

create policy "appointments_insert"
  on public.appointments for insert
  to authenticated
  with check (customer_id = auth.uid());

create policy "appointments_update"
  on public.appointments for update
  to authenticated
  using (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin())
  with check (customer_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());

-- ----------------------------------------------------------------------------
-- reviews
-- ----------------------------------------------------------------------------
alter table public.reviews enable row level security;

create policy "reviews_select"
  on public.reviews for select
  to anon, authenticated
  using (is_published or customer_id = auth.uid() or public.is_admin());

create policy "reviews_insert"
  on public.reviews for insert
  to authenticated
  with check (customer_id = auth.uid());

create policy "reviews_update"
  on public.reviews for update
  to authenticated
  using (customer_id = auth.uid() or public.is_admin())
  with check (customer_id = auth.uid() or public.is_admin());

create policy "reviews_delete"
  on public.reviews for delete
  to authenticated
  using (customer_id = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- notifications (no insert policy: server-side only, see 0007 migration)
-- ----------------------------------------------------------------------------
alter table public.notifications enable row level security;

create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (profile_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (profile_id = auth.uid());

-- ----------------------------------------------------------------------------
-- reports
-- ----------------------------------------------------------------------------
alter table public.reports enable row level security;

create policy "reports_select"
  on public.reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

create policy "reports_insert"
  on public.reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "reports_update_admin_only"
  on public.reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- billing: subscription_plans, subscriptions, payments
-- ----------------------------------------------------------------------------
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

create policy "subscription_plans_select_all"
  on public.subscription_plans for select
  to anon, authenticated
  using (true);

create policy "subscription_plans_super_admin_write"
  on public.subscription_plans for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "subscriptions_select"
  on public.subscriptions for select
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin());

-- No client insert/update policy: subscriptions are created/transitioned by
-- an admin or a trusted server context (Edge Function verifying payment),
-- never directly by a dealer, to prevent granting oneself a free upgrade.
create policy "subscriptions_admin_write"
  on public.subscriptions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "payments_select"
  on public.payments for select
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin());

-- No insert/update/delete policy at all: payments are written only by a
-- trusted server context using the service role, which bypasses RLS.
