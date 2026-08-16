-- ============================================================================
-- Carz Iraq — subscription plans, subscriptions & payments
-- ============================================================================

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  price_amount numeric(10, 2) not null default 0 check (price_amount >= 0),
  price_currency public.currency_code not null default 'USD',
  billing_interval text not null default 'MONTHLY' check (billing_interval in ('MONTHLY', 'YEARLY')),
  max_active_listings integer,
  max_branches integer,
  max_staff integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.subscription_plans.max_active_listings is
  'NULL means unlimited.';

create trigger subscription_plans_set_updated_at
  before update on public.subscription_plans
  for each row execute function public.set_updated_at();

-- Reference data (plan tiers), not sample/mock content -- seeded so the
-- platform has a working set of plans out of the box.
insert into public.subscription_plans
  (code, name, description, price_amount, price_currency, billing_interval, max_active_listings, max_branches, max_staff)
values
  ('FREE', 'Free', 'Get started with a limited showroom presence.', 0, 'USD', 'MONTHLY', 5, 1, 1),
  ('BASIC', 'Basic', 'For growing showrooms with a small team.', 29, 'USD', 'MONTHLY', 30, 2, 5),
  ('PRO', 'Pro', 'For established dealers with multiple branches.', 79, 'USD', 'MONTHLY', null, 10, 25);

-- ----------------------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id),
  status public.subscription_status not null default 'TRIALING',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_showroom_id_idx on public.subscriptions (showroom_id);
-- A showroom may only have one open (non-terminal) subscription at a time.
create unique index subscriptions_one_open_per_showroom_idx
  on public.subscriptions (showroom_id)
  where status in ('TRIALING', 'ACTIVE', 'PAST_DUE');

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  currency public.currency_code not null default 'USD',
  method public.payment_method not null,
  status public.payment_status not null default 'PENDING',
  external_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.payments is
  'Written exclusively by trusted server contexts (Edge Function verifying a payment gateway webhook, using the service role). No client-facing insert/update path -- see RLS policies.';

create index payments_showroom_id_idx on public.payments (showroom_id);
create index payments_subscription_id_idx on public.payments (subscription_id);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();
