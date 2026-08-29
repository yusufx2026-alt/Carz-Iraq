-- ============================================================================
-- Carz Iraq — TEST/DEV SEED DATA for the customer app (NOT for production)
-- ============================================================================
-- Populates brands, models, 4 fake approved dealers/showrooms/branches, and
-- ~36 published car listings (with a spread of is_featured/is_vip/is_best
-- flags, statuses, prices, years, and governorates) purely so the Customer
-- app's Home/Explore/Search/Brand/Showroom screens have real content to test
-- against -- the live `cars` table has 0 rows today, which is why Featured,
-- New Arrivals, VIP, Best, Nearby Showrooms and Recommended all render empty
-- (QuerySection intentionally hides a section with 0 results; that's by
-- design, not a bug).
--
-- Idempotent: safe to run more than once (every insert is guarded so re-
-- running never duplicates rows or errors).
--
-- Deliberately NOT included: car photos. Every image column in this schema
-- (car_images.storage_path, showrooms.logo_url/cover_image_url) stores a path
-- *inside a Supabase Storage bucket*, resolved to a URL at read time via
-- getPublicUrl() -- there is no way to fake that from a SQL migration without
-- actually uploading real binary files, which requires the service role key
-- (this assistant has no DB/Storage execution access at all, only the
-- ability to write .sql files for you to run). Every seeded car/showroom
-- below simply has no image row, which the app already renders correctly as
-- a plain gray placeholder (see CarCard.tsx / VehicleGallery.tsx's existing
-- "no images" branch) -- exactly the same state a brand-new real listing is
-- in before its dealer uploads photos. Attach real photos afterward through
-- the Dealer app's or Admin app's own (already-working) upload flow if you
-- want to test the gallery/zoom UI with real images.
--
-- To remove this seed data later: delete cars/showroom_branches/showrooms/
-- dealers rows created by the 4 fake dealer emails below (cascades handle
-- images/features), then delete the auth.users rows themselves (which
-- cascades to their profiles row).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Brands (idempotent: preserves any brand you already created via the
--    admin app, e.g. with a real uploaded logo -- never overwrites those).
-- ----------------------------------------------------------------------------
insert into public.brands (name, slug) values
  ('Toyota', 'toyota'),
  ('Hyundai', 'hyundai'),
  ('Kia', 'kia'),
  ('Nissan', 'nissan'),
  ('Honda', 'honda'),
  ('BMW', 'bmw'),
  ('Mercedes-Benz', 'mercedes-benz'),
  ('Ford', 'ford'),
  ('Chevrolet', 'chevrolet'),
  ('Lexus', 'lexus'),
  ('Mitsubishi', 'mitsubishi'),
  ('Genesis', 'genesis')
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Models (3 per brand). on conflict target matches the table's real
--    unique constraint (brand_id, name); slug is re-asserted on conflict so
--    the later join-by-slug below always resolves correctly either way.
-- ----------------------------------------------------------------------------
insert into public.models (brand_id, name, slug)
select b.id, v.name, v.slug
from (values
  ('toyota', 'Camry', 'toyota-camry'),
  ('toyota', 'Corolla', 'toyota-corolla'),
  ('toyota', 'Land Cruiser', 'toyota-land-cruiser'),
  ('hyundai', 'Elantra', 'hyundai-elantra'),
  ('hyundai', 'Tucson', 'hyundai-tucson'),
  ('hyundai', 'Sonata', 'hyundai-sonata'),
  ('kia', 'Sportage', 'kia-sportage'),
  ('kia', 'Optima', 'kia-optima'),
  ('kia', 'Sorento', 'kia-sorento'),
  ('nissan', 'Altima', 'nissan-altima'),
  ('nissan', 'Patrol', 'nissan-patrol'),
  ('nissan', 'Sunny', 'nissan-sunny'),
  ('honda', 'Civic', 'honda-civic'),
  ('honda', 'Accord', 'honda-accord'),
  ('honda', 'CR-V', 'honda-crv'),
  ('bmw', '3 Series', 'bmw-3-series'),
  ('bmw', '5 Series', 'bmw-5-series'),
  ('bmw', 'X5', 'bmw-x5'),
  ('mercedes-benz', 'C-Class', 'mercedes-c-class'),
  ('mercedes-benz', 'E-Class', 'mercedes-e-class'),
  ('mercedes-benz', 'GLE', 'mercedes-gle'),
  ('ford', 'F-150', 'ford-f150'),
  ('ford', 'Explorer', 'ford-explorer'),
  ('ford', 'Mustang', 'ford-mustang'),
  ('chevrolet', 'Malibu', 'chevrolet-malibu'),
  ('chevrolet', 'Tahoe', 'chevrolet-tahoe'),
  ('chevrolet', 'Camaro', 'chevrolet-camaro'),
  ('lexus', 'ES', 'lexus-es'),
  ('lexus', 'RX', 'lexus-rx'),
  ('lexus', 'LX', 'lexus-lx'),
  ('mitsubishi', 'Outlander', 'mitsubishi-outlander'),
  ('mitsubishi', 'Pajero', 'mitsubishi-pajero'),
  ('mitsubishi', 'Lancer', 'mitsubishi-lancer'),
  ('genesis', 'G80', 'genesis-g80'),
  ('genesis', 'GV70', 'genesis-gv70'),
  ('genesis', 'G90', 'genesis-g90')
) as v(brand_slug, name, slug)
join public.brands b on b.slug = v.brand_slug
on conflict (brand_id, name) do update set slug = excluded.slug;

-- ----------------------------------------------------------------------------
-- 3. Four fake dealer accounts (real auth.users rows -- profiles.id is
--    FK'd to auth.users.id, so a real backing user is unavoidable).
--    handle_new_user() auto-creates each matching `profiles` row.
-- ----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  v.email, crypt('CarzIraqTest#2026', gen_salt('bf')),
  now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('role', 'DEALER_OWNER', 'full_name', v.full_name), now(), now(), '', '', '', ''
from (values
  ('baghdad.dealer@carziraq-testdata.local', 'Ahmed Al-Baghdadi'),
  ('erbil.dealer@carziraq-testdata.local', 'Dara Hawrami'),
  ('basra.dealer@carziraq-testdata.local', 'Sara Al-Basri'),
  ('najaf.dealer@carziraq-testdata.local', 'Karrar Al-Najafi')
) as v(email, full_name)
where not exists (select 1 from auth.users u where u.email = v.email);

-- ----------------------------------------------------------------------------
-- 4. Dealers
-- ----------------------------------------------------------------------------
insert into public.dealers (owner_id, business_name, verification_status, verified_at)
select p.id, v.business_name, 'APPROVED', now()
from (values
  ('baghdad.dealer@carziraq-testdata.local', 'Baghdad Auto Gallery LLC'),
  ('erbil.dealer@carziraq-testdata.local', 'Erbil Elite Motors LLC'),
  ('basra.dealer@carziraq-testdata.local', 'Basra Car Center LLC'),
  ('najaf.dealer@carziraq-testdata.local', 'Najaf Prestige Autos LLC')
) as v(email, business_name)
join public.profiles p on p.email = v.email
on conflict (owner_id) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Showrooms (APPROVED, one per dealer)
-- ----------------------------------------------------------------------------
insert into public.showrooms (dealer_id, name, slug, description, status, phone, whatsapp_number, approved_at)
select d.id, v.name, v.slug, v.description, 'APPROVED', v.phone, v.phone, now()
from (values
  ('baghdad.dealer@carziraq-testdata.local', 'Baghdad Auto Gallery', 'baghdad-auto-gallery',
   'A trusted showroom in the heart of Baghdad offering a wide range of sedans and SUVs.', '0000000000'),
  ('erbil.dealer@carziraq-testdata.local', 'Erbil Elite Motors', 'erbil-elite-motors',
   'Premium and luxury vehicles serving the Erbil and Kurdistan region.', '0000000000'),
  ('basra.dealer@carziraq-testdata.local', 'Basra Car Center', 'basra-car-center',
   'Family-run dealership in Basra with competitively priced used cars.', '0000000000'),
  ('najaf.dealer@carziraq-testdata.local', 'Najaf Prestige Autos', 'najaf-prestige-autos',
   'Najaf''s destination for late-model and certified pre-owned vehicles.', '0000000000')
) as v(email, name, slug, description, phone)
join public.dealers d on d.owner_id = (select p.id from public.profiles p where p.email = v.email)
on conflict (slug) do nothing;

-- Fixes phone/whatsapp_number on showrooms already inserted by an earlier
-- run of this same file (the insert above is on-conflict-do-nothing, so it
-- never touches an existing row) -- safe to run any number of times.
update public.showrooms
set phone = '0000000000', whatsapp_number = '0000000000'
where slug in ('baghdad-auto-gallery', 'erbil-elite-motors', 'basra-car-center', 'najaf-prestige-autos');

-- ----------------------------------------------------------------------------
-- 6. Branches (one primary branch per showroom)
-- ----------------------------------------------------------------------------
insert into public.showroom_branches (showroom_id, name, is_primary, governorate, address_line)
select s.id, v.branch_name, true, v.governorate::public.iraq_governorate, v.address_line
from (values
  ('baghdad-auto-gallery', 'Main Branch', 'BAGHDAD', 'Al-Mansour District, Baghdad'),
  ('erbil-elite-motors', 'Main Branch', 'ERBIL', '60 Meter Road, Erbil'),
  ('basra-car-center', 'Main Branch', 'BASRA', 'Al-Ashar District, Basra'),
  ('najaf-prestige-autos', 'Main Branch', 'NAJAF', 'Al-Manathira District, Najaf')
) as v(showroom_slug, branch_name, governorate, address_line)
join public.showrooms s on s.slug = v.showroom_slug
where not exists (
  select 1 from public.showroom_branches sb where sb.showroom_id = s.id
);

-- ----------------------------------------------------------------------------
-- 7. A generous (unlimited-listings) active subscription per showroom, so
--    seeded showrooms behave normally if you later open them in the Dealer
--    app too. (provision_default_subscription() only fires on an UPDATE of
--    showrooms.status, not this direct INSERT-as-APPROVED, so it never ran.)
-- ----------------------------------------------------------------------------
insert into public.subscriptions (showroom_id, plan_id, status, current_period_start, current_period_end)
select s.id, sp.id, 'ACTIVE', now(), now() + interval '1 year'
from public.showrooms s
join public.subscription_plans sp on sp.code = 'PRO'
where s.slug in ('baghdad-auto-gallery', 'erbil-elite-motors', 'basra-car-center', 'najaf-prestige-autos')
  and not exists (
    select 1 from public.subscriptions sub
    where sub.showroom_id = s.id and sub.status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
  );

-- ----------------------------------------------------------------------------
-- 8. Cars -- 36 published listings spread across the 4 showrooms/12 brands,
--    with a mix of statuses, prices, years, and is_featured/is_vip/is_best
--    flags so every Home section (Featured, VIP, Best, New Arrivals,
--    Recommended) and Explore/Search/Brand/Showroom screens have content.
-- ----------------------------------------------------------------------------
with seed_cars (showroom_slug, brand_slug, model_slug, title, year, mileage_km, price_amount,
                condition, fuel_type, transmission, drivetrain, body_type, exterior_color,
                status, is_featured, is_vip, is_best, days_ago) as (
  values
  ('baghdad-auto-gallery', 'toyota', 'toyota-camry', '2022 Toyota Camry SE', 2022, 32000, 42000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'White', 'PUBLISHED', true, false, true, 2),
  ('erbil-elite-motors', 'toyota', 'toyota-corolla', '2021 Toyota Corolla LE', 2021, 45000, 31000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'Silver', 'PUBLISHED', false, false, true, 5),
  ('basra-car-center', 'toyota', 'toyota-land-cruiser', '2023 Toyota Land Cruiser VXR', 2023, 12000, 145000000, 'USED', 'PETROL', 'AUTOMATIC', 'FOUR_WD', 'SUV', 'Black', 'PUBLISHED', false, true, false, 1),

  ('najaf-prestige-autos', 'hyundai', 'hyundai-elantra', '2020 Hyundai Elantra GL', 2020, 60000, 24000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'Blue', 'PUBLISHED', true, false, true, 10),
  ('baghdad-auto-gallery', 'hyundai', 'hyundai-tucson', '2022 Hyundai Tucson Limited', 2022, 28000, 47000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'White', 'PUBLISHED', false, false, false, 15),
  ('erbil-elite-motors', 'hyundai', 'hyundai-sonata', '2019 Hyundai Sonata SEL', 2019, 80000, 21000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'Grey', 'SOLD', false, false, false, 40),

  ('basra-car-center', 'kia', 'kia-sportage', '2023 Kia Sportage GT-Line', 2023, 8000, 52000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'Red', 'PUBLISHED', true, false, false, 3),
  ('najaf-prestige-autos', 'kia', 'kia-optima', '2020 Kia Optima LX', 2020, 55000, 26000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'White', 'PUBLISHED', false, false, true, 20),
  ('baghdad-auto-gallery', 'kia', 'kia-sorento', '2021 Kia Sorento SX', 2021, 40000, 58000000, 'USED', 'DIESEL', 'AUTOMATIC', 'AWD', 'SUV', 'Black', 'RESERVED', false, true, false, 7),

  ('erbil-elite-motors', 'nissan', 'nissan-altima', '2019 Nissan Altima SV', 2019, 70000, 20000000, 'USED', 'PETROL', 'CVT', 'FWD', 'SEDAN', 'Silver', 'PUBLISHED', false, false, true, 25),
  ('basra-car-center', 'nissan', 'nissan-patrol', '2022 Nissan Patrol Platinum', 2022, 22000, 135000000, 'USED', 'PETROL', 'AUTOMATIC', 'FOUR_WD', 'SUV', 'White', 'PUBLISHED', true, true, false, 4),
  ('najaf-prestige-autos', 'nissan', 'nissan-sunny', '2018 Nissan Sunny SV', 2018, 90000, 12000000, 'USED', 'PETROL', 'MANUAL', 'FWD', 'SEDAN', 'Grey', 'PUBLISHED', false, false, true, 35),

  ('baghdad-auto-gallery', 'honda', 'honda-civic', '2021 Honda Civic EX', 2021, 38000, 34000000, 'USED', 'PETROL', 'CVT', 'FWD', 'SEDAN', 'Blue', 'PUBLISHED', true, false, false, 6),
  ('erbil-elite-motors', 'honda', 'honda-accord', '2020 Honda Accord Sport', 2020, 50000, 39000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'Black', 'PUBLISHED', false, false, false, 18),
  ('basra-car-center', 'honda', 'honda-crv', '2022 Honda CR-V EX-L', 2022, 20000, 55000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'White', 'PUBLISHED', false, false, true, 9),

  ('najaf-prestige-autos', 'bmw', 'bmw-3-series', '2021 BMW 330i M Sport', 2021, 30000, 68000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'Black', 'PUBLISHED', true, true, false, 2),
  ('baghdad-auto-gallery', 'bmw', 'bmw-5-series', '2020 BMW 530i', 2020, 45000, 82000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'White', 'PUBLISHED', false, true, false, 12),
  ('erbil-elite-motors', 'bmw', 'bmw-x5', '2023 BMW X5 xDrive40i', 2023, 10000, 165000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'Grey', 'PUBLISHED', false, true, false, 1),

  ('basra-car-center', 'mercedes-benz', 'mercedes-c-class', '2021 Mercedes-Benz C300', 2021, 33000, 71000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'Silver', 'PUBLISHED', true, true, false, 5),
  ('najaf-prestige-autos', 'mercedes-benz', 'mercedes-e-class', '2019 Mercedes-Benz E300', 2019, 65000, 65000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'Black', 'PUBLISHED', false, false, false, 28),
  ('baghdad-auto-gallery', 'mercedes-benz', 'mercedes-gle', '2022 Mercedes-Benz GLE 350', 2022, 18000, 155000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'White', 'PUBLISHED', false, true, false, 3),

  ('erbil-elite-motors', 'ford', 'ford-f150', '2021 Ford F-150 XLT', 2021, 40000, 62000000, 'USED', 'PETROL', 'AUTOMATIC', 'FOUR_WD', 'PICKUP', 'Blue', 'PUBLISHED', true, false, false, 14),
  ('basra-car-center', 'ford', 'ford-explorer', '2020 Ford Explorer XLT', 2020, 52000, 48000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'White', 'PUBLISHED', false, false, true, 22),
  ('najaf-prestige-autos', 'ford', 'ford-mustang', '2022 Ford Mustang GT', 2022, 15000, 78000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'COUPE', 'Red', 'PUBLISHED', false, false, false, 8),

  ('baghdad-auto-gallery', 'chevrolet', 'chevrolet-malibu', '2020 Chevrolet Malibu LT', 2020, 58000, 27000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'Grey', 'PUBLISHED', true, false, true, 16),
  ('erbil-elite-motors', 'chevrolet', 'chevrolet-tahoe', '2021 Chevrolet Tahoe LT', 2021, 35000, 95000000, 'USED', 'PETROL', 'AUTOMATIC', 'FOUR_WD', 'SUV', 'Black', 'PUBLISHED', false, false, false, 6),
  ('basra-car-center', 'chevrolet', 'chevrolet-camaro', '2023 Chevrolet Camaro SS', 2023, 6000, 88000000, 'NEW', 'PETROL', 'AUTOMATIC', 'RWD', 'COUPE', 'Yellow', 'PUBLISHED', false, false, false, 0),

  ('najaf-prestige-autos', 'lexus', 'lexus-es', '2021 Lexus ES 350', 2021, 29000, 72000000, 'USED', 'PETROL', 'AUTOMATIC', 'FWD', 'SEDAN', 'White', 'PUBLISHED', true, true, false, 4),
  ('baghdad-auto-gallery', 'lexus', 'lexus-rx', '2022 Lexus RX 350', 2022, 21000, 98000000, 'USED', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'Black', 'PUBLISHED', false, true, false, 2),
  ('erbil-elite-motors', 'lexus', 'lexus-lx', '2023 Lexus LX 600', 2023, 9000, 175000000, 'USED', 'PETROL', 'AUTOMATIC', 'FOUR_WD', 'SUV', 'White', 'RESERVED', false, true, false, 1),

  ('basra-car-center', 'mitsubishi', 'mitsubishi-outlander', '2020 Mitsubishi Outlander ES', 2020, 47000, 33000000, 'USED', 'PETROL', 'CVT', 'AWD', 'SUV', 'Silver', 'PUBLISHED', true, false, false, 19),
  ('najaf-prestige-autos', 'mitsubishi', 'mitsubishi-pajero', '2019 Mitsubishi Pajero GLS', 2019, 75000, 42000000, 'USED', 'DIESEL', 'AUTOMATIC', 'FOUR_WD', 'SUV', 'Black', 'PUBLISHED', false, false, true, 30),
  ('baghdad-auto-gallery', 'mitsubishi', 'mitsubishi-lancer', '2017 Mitsubishi Lancer GT', 2017, 95000, 14000000, 'USED', 'PETROL', 'MANUAL', 'FWD', 'SEDAN', 'White', 'SOLD', false, false, false, 50),

  ('erbil-elite-motors', 'genesis', 'genesis-g80', '2022 Genesis G80 3.5T', 2022, 17000, 89000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'Black', 'PUBLISHED', true, true, false, 3),
  ('basra-car-center', 'genesis', 'genesis-gv70', '2023 Genesis GV70 3.5T', 2023, 5000, 105000000, 'NEW', 'PETROL', 'AUTOMATIC', 'AWD', 'SUV', 'White', 'PUBLISHED', false, true, false, 0),
  ('najaf-prestige-autos', 'genesis', 'genesis-g90', '2021 Genesis G90 5.0', 2021, 24000, 138000000, 'USED', 'PETROL', 'AUTOMATIC', 'RWD', 'SEDAN', 'Grey', 'PUBLISHED', false, false, false, 11)
)
insert into public.cars (
  showroom_id, branch_id, created_by, brand_id, model_id, title, condition, year, mileage_km,
  price_amount, price_currency, exterior_color, fuel_type, transmission, drivetrain, body_type,
  status, is_featured, is_vip, is_best, published_at, created_at
)
select
  s.id, sb.id, owner.id, b.id, m.id, sc.title, sc.condition::public.condition_type, sc.year, sc.mileage_km,
  sc.price_amount, 'IQD', sc.exterior_color, sc.fuel_type::public.fuel_type, sc.transmission::public.transmission_type,
  sc.drivetrain::public.drivetrain_type, sc.body_type::public.body_type,
  sc.status::public.listing_status, sc.is_featured, sc.is_vip, sc.is_best,
  now() - (sc.days_ago || ' days')::interval, now() - (sc.days_ago || ' days')::interval
from seed_cars sc
join public.showrooms s on s.slug = sc.showroom_slug
join public.showroom_branches sb on sb.showroom_id = s.id and sb.is_primary
join public.dealers d on d.id = s.dealer_id
join public.profiles owner on owner.id = d.owner_id
join public.brands b on b.slug = sc.brand_slug
join public.models m on m.slug = sc.model_slug and m.brand_id = b.id
where not exists (
  select 1 from public.cars c2 where c2.showroom_id = s.id and c2.title = sc.title
);
