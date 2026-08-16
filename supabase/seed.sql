-- ============================================================================
-- Carz Iraq — Seed data
-- ============================================================================
-- This file seeds the vehicle *catalog* only: real car brands, real model
-- names, and common equipment features. This is reference/lookup data every
-- deployment needs to be useful on day one -- the same list any car
-- marketplace would ship with -- not sample content standing in for real
-- usage.
--
-- Do NOT add sample users, dealers, showrooms, listings, conversations, or
-- any other row that implies a real person or transaction. Those must come
-- from real Supabase Auth sign-ups and real dealer activity; fabricating them
-- here would defeat the point of building against a real backend (see
-- docs/ARCHITECTURE.md §1). subscription_plans and roles are already seeded
-- by their own migrations (billing.sql, roles_and_profiles.sql) for the same
-- reason: they're fixed platform reference data, not "this looks used" filler.
--
-- Safe to re-run: every insert is guarded with ON CONFLICT DO NOTHING against
-- the relevant unique constraint.
--
-- Usage: supabase db push applies migrations only. Load this separately, e.g.
--   psql "$DATABASE_URL" -f supabase/seed.sql
-- or paste it into the Supabase SQL editor after the migrations have run.

-- ----------------------------------------------------------------------------
-- Brands
-- ----------------------------------------------------------------------------
insert into public.brands (name, slug) values
  ('Toyota', 'toyota'),
  ('Hyundai', 'hyundai'),
  ('Kia', 'kia'),
  ('Nissan', 'nissan'),
  ('Honda', 'honda'),
  ('Mercedes-Benz', 'mercedes-benz'),
  ('BMW', 'bmw'),
  ('Chevrolet', 'chevrolet'),
  ('Ford', 'ford'),
  ('Mitsubishi', 'mitsubishi'),
  ('Lexus', 'lexus'),
  ('Genesis', 'genesis')
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- Models
-- ----------------------------------------------------------------------------
insert into public.models (brand_id, name, slug, body_type)
select b.id, v.name, v.slug, v.body_type::public.body_type
from public.brands b
join (values
  ('toyota', 'Corolla', 'corolla', 'SEDAN'),
  ('toyota', 'Camry', 'camry', 'SEDAN'),
  ('toyota', 'Land Cruiser', 'land-cruiser', 'SUV'),
  ('toyota', 'Prado', 'prado', 'SUV'),
  ('toyota', 'Hilux', 'hilux', 'PICKUP'),
  ('toyota', 'RAV4', 'rav4', 'SUV'),

  ('hyundai', 'Elantra', 'elantra', 'SEDAN'),
  ('hyundai', 'Sonata', 'sonata', 'SEDAN'),
  ('hyundai', 'Tucson', 'tucson', 'SUV'),
  ('hyundai', 'Santa Fe', 'santa-fe', 'SUV'),
  ('hyundai', 'Accent', 'accent', 'SEDAN'),

  ('kia', 'Optima', 'optima', 'SEDAN'),
  ('kia', 'Sportage', 'sportage', 'SUV'),
  ('kia', 'Sorento', 'sorento', 'SUV'),
  ('kia', 'Cerato', 'cerato', 'SEDAN'),
  ('kia', 'Picanto', 'picanto', 'HATCHBACK'),

  ('nissan', 'Altima', 'altima', 'SEDAN'),
  ('nissan', 'Sunny', 'sunny', 'SEDAN'),
  ('nissan', 'Patrol', 'patrol', 'SUV'),
  ('nissan', 'X-Trail', 'x-trail', 'SUV'),
  ('nissan', 'Kicks', 'kicks', 'CROSSOVER'),

  ('honda', 'Civic', 'civic', 'SEDAN'),
  ('honda', 'Accord', 'accord', 'SEDAN'),
  ('honda', 'CR-V', 'cr-v', 'SUV'),
  ('honda', 'City', 'city', 'SEDAN'),

  ('mercedes-benz', 'C-Class', 'c-class', 'SEDAN'),
  ('mercedes-benz', 'E-Class', 'e-class', 'SEDAN'),
  ('mercedes-benz', 'S-Class', 's-class', 'SEDAN'),
  ('mercedes-benz', 'GLE', 'gle', 'SUV'),
  ('mercedes-benz', 'GLC', 'glc', 'SUV'),

  ('bmw', '3 Series', '3-series', 'SEDAN'),
  ('bmw', '5 Series', '5-series', 'SEDAN'),
  ('bmw', '7 Series', '7-series', 'SEDAN'),
  ('bmw', 'X5', 'x5', 'SUV'),
  ('bmw', 'X3', 'x3', 'SUV'),

  ('chevrolet', 'Malibu', 'malibu', 'SEDAN'),
  ('chevrolet', 'Cruze', 'cruze', 'SEDAN'),
  ('chevrolet', 'Tahoe', 'tahoe', 'SUV'),
  ('chevrolet', 'Silverado', 'silverado', 'PICKUP'),

  ('ford', 'F-150', 'f-150', 'PICKUP'),
  ('ford', 'Explorer', 'explorer', 'SUV'),
  ('ford', 'Edge', 'edge', 'SUV'),
  ('ford', 'Focus', 'focus', 'HATCHBACK'),

  ('mitsubishi', 'Lancer', 'lancer', 'SEDAN'),
  ('mitsubishi', 'Pajero', 'pajero', 'SUV'),
  ('mitsubishi', 'Outlander', 'outlander', 'SUV'),
  ('mitsubishi', 'ASX', 'asx', 'CROSSOVER'),

  ('lexus', 'ES', 'es', 'SEDAN'),
  ('lexus', 'RX', 'rx', 'SUV'),
  ('lexus', 'LX', 'lx', 'SUV'),
  ('lexus', 'GX', 'gx', 'SUV'),

  ('genesis', 'G80', 'g80', 'SEDAN'),
  ('genesis', 'G90', 'g90', 'SEDAN'),
  ('genesis', 'GV80', 'gv80', 'SUV')
) as v(brand_slug, name, slug, body_type) on b.slug = v.brand_slug
on conflict (brand_id, name) do nothing;

-- ----------------------------------------------------------------------------
-- Car features
-- ----------------------------------------------------------------------------
insert into public.car_features (name_en, name_ar, category, icon) values
  ('Air Conditioning', 'مكيف هواء', 'COMFORT', 'wind'),
  ('Leather Seats', 'مقاعد جلد', 'COMFORT', 'armchair'),
  ('Power Windows', 'نوافذ كهربائية', 'COMFORT', 'square'),
  ('Heated Seats', 'مقاعد مدفأة', 'COMFORT', 'flame'),
  ('Third-Row Seating', 'صف ثالث للمقاعد', 'COMFORT', 'users'),
  ('Sunroof', 'فتحة سقف', 'COMFORT', 'sun'),
  ('Anti-lock Braking System (ABS)', 'نظام الفرامل المانعة للانغلاق', 'SAFETY', 'shield'),
  ('Airbags', 'وسائد هوائية', 'SAFETY', 'shield-check'),
  ('Rear Camera', 'كاميرا خلفية', 'SAFETY', 'camera'),
  ('Parking Sensors', 'حساسات ركن', 'SAFETY', 'radar'),
  ('Bluetooth', 'بلوتوث', 'TECHNOLOGY', 'bluetooth'),
  ('Navigation System', 'نظام ملاحة', 'TECHNOLOGY', 'map'),
  ('Cruise Control', 'مثبت السرعة', 'TECHNOLOGY', 'gauge'),
  ('Keyless Entry', 'دخول بدون مفتاح', 'TECHNOLOGY', 'key'),
  ('Alloy Wheels', 'جنوط معدنية', 'EXTERIOR', 'disc'),
  ('Fog Lights', 'أضواء الضباب', 'EXTERIOR', 'lightbulb'),
  ('Roof Rails', 'حواجز السقف', 'EXTERIOR', 'grip-horizontal'),
  ('Turbocharged Engine', 'محرك توربو', 'PERFORMANCE', 'zap'),
  ('Sport Mode', 'وضع رياضي', 'PERFORMANCE', 'gauge-circle')
on conflict (name_en) do nothing;
