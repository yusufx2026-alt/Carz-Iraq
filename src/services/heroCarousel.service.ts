import { supabase } from '@/lib/supabase';
import type {
  HeroButtonActionEnum,
  HeroSlideStatusEnum,
} from '@/types/database.types';

export interface ActiveHeroSlide {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url: string;
  mobile_image_url: string | null;
  button_text: string | null;
  button_action: HeroButtonActionEnum;
  button_target_id: string | null;
  button_url: string | null;
  secondary_button_text: string | null;
  secondary_button_action: HeroButtonActionEnum;
  secondary_button_target_id: string | null;
  secondary_button_url: string | null;
  display_order: number;
  status: HeroSlideStatusEnum;
}

export const heroCarouselService = {
  /**
   * Fetch eligible active hero slides for the customer home screen
   */
  async getActiveSlides(locale = 'en'): Promise<ActiveHeroSlide[]> {
    // 1. Try calling the database RPC
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      'get_active_hero_slides',
      { p_locale: locale },
    );

    if (!rpcError && rpcData && rpcData.length > 0) {
      return rpcData as ActiveHeroSlide[];
    }

    // 2. Direct table fallback if RPC is not yet applied on local/remote instance
    const nowIso = new Date().toISOString();
    const { data: tableData, error: tableError } = await supabase
      .from('hero_slides')
      .select('*')
      .in('status', ['ACTIVE', 'SCHEDULED'])
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (tableError || !tableData) {
      return [];
    }

    // Filter scheduled slides locally if needed
    const active = tableData.filter((slide) => {
      if (slide.status === 'ACTIVE') {
        if (slide.end_at && slide.end_at < nowIso) return false;
        return true;
      }
      if (slide.status === 'SCHEDULED') {
        if (slide.start_at && slide.start_at > nowIso) return false;
        if (slide.end_at && slide.end_at < nowIso) return false;
        return true;
      }
      return false;
    });

    return active.map((slide) => {
      const title =
        locale === 'ar'
          ? slide.title_ar || slide.title_en
          : locale === 'ku' && slide.title_ku
          ? slide.title_ku
          : slide.title_en;

      const subtitle =
        locale === 'ar'
          ? slide.subtitle_ar || slide.subtitle_en
          : locale === 'ku' && slide.subtitle_ku
          ? slide.subtitle_ku
          : slide.subtitle_en;

      const description =
        locale === 'ar'
          ? slide.description_ar || slide.description_en
          : locale === 'ku' && slide.description_ku
          ? slide.description_ku
          : slide.description_en;

      const button_text =
        locale === 'ar'
          ? slide.button_text_ar || slide.button_text_en
          : locale === 'ku' && slide.button_text_ku
          ? slide.button_text_ku
          : slide.button_text_en;

      const secondary_button_text =
        locale === 'ar'
          ? slide.secondary_button_text_ar || slide.secondary_button_text_en
          : locale === 'ku' && slide.secondary_button_text_ku
          ? slide.secondary_button_text_ku
          : slide.secondary_button_text_en;

      return {
        id: slide.id,
        title,
        subtitle,
        description,
        image_url: slide.image_url,
        mobile_image_url: slide.mobile_image_url || slide.image_url,
        button_text,
        button_action: slide.button_action,
        button_target_id: slide.button_target_id,
        button_url: slide.button_url,
        secondary_button_text,
        secondary_button_action: slide.secondary_button_action,
        secondary_button_target_id: slide.secondary_button_target_id,
        secondary_button_url: slide.secondary_button_url,
        display_order: slide.display_order,
        status: slide.status,
      };
    });
  },

  /**
   * Log slide impression or click event
   */
  async recordEvent(
    slideId: string,
    eventType: 'IMPRESSION' | 'CLICK',
    userId?: string | null,
  ): Promise<void> {
    try {
      await supabase.rpc('record_hero_slide_event', {
        p_slide_id: slideId,
        p_event_type: eventType,
        p_user_id: userId ?? null,
      });
    } catch {
      // Non-blocking telemetry
    }
  },
};
