-- =============================================================================
-- Migration: 20260816092400_hero_slides.sql
-- Description: Creates hero_slides and hero_slide_events tables, enums, RPCs,
--              storage bucket configuration, and RLS policies for Super Admin
--              Hero Carousel Management.
-- =============================================================================

-- 1. Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'hero_slide_status') THEN
    CREATE TYPE hero_slide_status AS ENUM (
      'DRAFT',
      'ACTIVE',
      'INACTIVE',
      'SCHEDULED',
      'EXPIRED'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'hero_button_action') THEN
    CREATE TYPE hero_button_action AS ENUM (
      'VIEW_VEHICLE',
      'VIEW_SHOWROOM',
      'VIEW_BRAND',
      'VIEW_SEARCH',
      'VIEW_COLLECTION',
      'OPEN_URL',
      'NONE'
    );
  END IF;
END $$;

-- 2. hero_slides Table
CREATE TABLE IF NOT EXISTS public.hero_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Trilingual localization
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_ku TEXT,

  subtitle_en TEXT,
  subtitle_ar TEXT,
  subtitle_ku TEXT,

  description_en TEXT,
  description_ar TEXT,
  description_ku TEXT,

  -- Media assets (Storage paths in 'hero-carousel' bucket or URLs)
  image_url TEXT NOT NULL,
  mobile_image_url TEXT,

  -- Primary Button
  button_text_en TEXT,
  button_text_ar TEXT,
  button_text_ku TEXT,
  button_action hero_button_action NOT NULL DEFAULT 'NONE',
  button_target_id TEXT,
  button_url TEXT,

  -- Secondary Button (optional)
  secondary_button_text_en TEXT,
  secondary_button_text_ar TEXT,
  secondary_button_text_ku TEXT,
  secondary_button_action hero_button_action NOT NULL DEFAULT 'NONE',
  secondary_button_target_id TEXT,
  secondary_button_url TEXT,

  -- Status & Scheduling
  status hero_slide_status NOT NULL DEFAULT 'DRAFT',
  display_order INTEGER NOT NULL DEFAULT 0,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,

  -- Analytics counters (cached aggregations)
  impressions_count INTEGER NOT NULL DEFAULT 0,
  clicks_count INTEGER NOT NULL DEFAULT 0,

  -- Metadata
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for ordering and filtering
CREATE INDEX IF NOT EXISTS idx_hero_slides_status_order ON public.hero_slides (status, display_order);
CREATE INDEX IF NOT EXISTS idx_hero_slides_schedule ON public.hero_slides (start_at, end_at);

-- 3. hero_slide_events Table (for impression & click tracking)
CREATE TABLE IF NOT EXISTS public.hero_slide_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slide_id UUID NOT NULL REFERENCES public.hero_slides(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('IMPRESSION', 'CLICK')),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hero_slide_events_slide_type ON public.hero_slide_events (slide_id, event_type, created_at);

-- 4. Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_hero_slides_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_hero_slides_updated_at ON public.hero_slides;
CREATE TRIGGER tr_hero_slides_updated_at
  BEFORE UPDATE ON public.hero_slides
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_hero_slides_updated_at();

-- 5. RPC: get_active_hero_slides
-- Returns active and validly scheduled hero slides
CREATE OR REPLACE FUNCTION public.get_active_hero_slides(p_locale TEXT DEFAULT 'en')
RETURNS TABLE (
  id UUID,
  title TEXT,
  subtitle TEXT,
  description TEXT,
  image_url TEXT,
  mobile_image_url TEXT,
  button_text TEXT,
  button_action hero_button_action,
  button_target_id TEXT,
  button_url TEXT,
  secondary_button_text TEXT,
  secondary_button_action hero_button_action,
  secondary_button_target_id TEXT,
  secondary_button_url TEXT,
  display_order INTEGER,
  status hero_slide_status
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    hs.id,
    CASE 
      WHEN p_locale = 'ar' THEN hs.title_ar
      WHEN p_locale = 'ku' AND hs.title_ku IS NOT NULL THEN hs.title_ku
      ELSE hs.title_en
    END AS title,
    CASE 
      WHEN p_locale = 'ar' THEN COALESCE(hs.subtitle_ar, hs.subtitle_en)
      WHEN p_locale = 'ku' AND hs.subtitle_ku IS NOT NULL THEN hs.subtitle_ku
      ELSE hs.subtitle_en
    END AS subtitle,
    CASE 
      WHEN p_locale = 'ar' THEN COALESCE(hs.description_ar, hs.description_en)
      WHEN p_locale = 'ku' AND hs.description_ku IS NOT NULL THEN hs.description_ku
      ELSE hs.description_en
    END AS description,
    hs.image_url,
    COALESCE(hs.mobile_image_url, hs.image_url) AS mobile_image_url,
    CASE 
      WHEN p_locale = 'ar' THEN COALESCE(hs.button_text_ar, hs.button_text_en)
      WHEN p_locale = 'ku' AND hs.button_text_ku IS NOT NULL THEN hs.button_text_ku
      ELSE hs.button_text_en
    END AS button_text,
    hs.button_action,
    hs.button_target_id,
    hs.button_url,
    CASE 
      WHEN p_locale = 'ar' THEN COALESCE(hs.secondary_button_text_ar, hs.secondary_button_text_en)
      WHEN p_locale = 'ku' AND hs.secondary_button_text_ku IS NOT NULL THEN hs.secondary_button_text_ku
      ELSE hs.secondary_button_text_en
    END AS secondary_button_text,
    hs.secondary_button_action,
    hs.secondary_button_target_id,
    hs.secondary_button_url,
    hs.display_order,
    hs.status
  FROM public.hero_slides hs
  WHERE 
    (
      hs.status = 'ACTIVE' 
      OR (
        hs.status = 'SCHEDULED' 
        AND (hs.start_at IS NULL OR hs.start_at <= now())
        AND (hs.end_at IS NULL OR hs.end_at >= now())
      )
    )
    AND (hs.end_at IS NULL OR hs.end_at >= now())
  ORDER BY hs.display_order ASC, hs.created_at DESC;
$$;

-- 6. RPC: record_hero_slide_event
CREATE OR REPLACE FUNCTION public.record_hero_slide_event(
  p_slide_id UUID,
  p_event_type TEXT,
  p_user_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_event_type NOT IN ('IMPRESSION', 'CLICK') THEN
    RAISE EXCEPTION 'Invalid event type: %', p_event_type;
  END IF;

  -- Insert event log
  INSERT INTO public.hero_slide_events (slide_id, event_type, user_id, metadata)
  VALUES (p_slide_id, p_event_type, p_user_id, p_metadata);

  -- Atomic counter increment
  IF p_event_type = 'IMPRESSION' THEN
    UPDATE public.hero_slides
    SET impressions_count = impressions_count + 1
    WHERE id = p_slide_id;
  ELSIF p_event_type = 'CLICK' THEN
    UPDATE public.hero_slides
    SET clicks_count = clicks_count + 1
    WHERE id = p_slide_id;
  END IF;
END;
$$;

-- 7. RPC: reorder_hero_slides
CREATE OR REPLACE FUNCTION public.reorder_hero_slides(p_slide_ids UUID[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_idx INTEGER;
  v_id UUID;
BEGIN
  -- Verify caller is super admin
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Unauthorized: only Super Admins can reorder slides';
  END IF;

  FOR v_idx IN 1..array_length(p_slide_ids, 1) LOOP
    v_id := p_slide_ids[v_idx];
    UPDATE public.hero_slides
    SET display_order = v_idx
    WHERE id = v_id;
  END LOOP;
END;
$$;

-- 8. RLS Policies
ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slide_events ENABLE ROW LEVEL SECURITY;

-- hero_slides policies
DROP POLICY IF EXISTS "Public can view active slides" ON public.hero_slides;
CREATE POLICY "Public can view active slides"
  ON public.hero_slides
  FOR SELECT
  USING (
    status = 'ACTIVE'
    OR (
      status = 'SCHEDULED'
      AND (start_at IS NULL OR start_at <= now())
      AND (end_at IS NULL OR end_at >= now())
    )
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "Super Admin can manage all hero slides" ON public.hero_slides;
CREATE POLICY "Super Admin can manage all hero slides"
  ON public.hero_slides
  FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- hero_slide_events policies
DROP POLICY IF EXISTS "Anyone can record slide events" ON public.hero_slide_events;
CREATE POLICY "Anyone can record slide events"
  ON public.hero_slide_events
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Super Admin can view slide events" ON public.hero_slide_events;
CREATE POLICY "Super Admin can view slide events"
  ON public.hero_slide_events
  FOR SELECT
  USING (public.is_super_admin());

-- 9. Storage Bucket setup
INSERT INTO storage.buckets (id, name, public)
VALUES ('hero-carousel', 'hero-carousel', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies for hero-carousel
DROP POLICY IF EXISTS "Public can read hero carousel storage" ON storage.objects;
CREATE POLICY "Public can read hero carousel storage"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'hero-carousel');

DROP POLICY IF EXISTS "Super Admin can upload hero carousel storage" ON storage.objects;
CREATE POLICY "Super Admin can upload hero carousel storage"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'hero-carousel' AND public.is_super_admin());

DROP POLICY IF EXISTS "Super Admin can update hero carousel storage" ON storage.objects;
CREATE POLICY "Super Admin can update hero carousel storage"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'hero-carousel' AND public.is_super_admin());

DROP POLICY IF EXISTS "Super Admin can delete hero carousel storage" ON storage.objects;
CREATE POLICY "Super Admin can delete hero carousel storage"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'hero-carousel' AND public.is_super_admin());
