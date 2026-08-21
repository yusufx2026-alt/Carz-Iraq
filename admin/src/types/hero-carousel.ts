import type {
  Database,
  HeroButtonActionEnum,
  HeroSlideStatusEnum,
} from './database.types';

export type HeroSlide = Database['public']['Tables']['hero_slides']['Row'];
export type HeroSlideInsert = Database['public']['Tables']['hero_slides']['Insert'];
export type HeroSlideUpdate = Database['public']['Tables']['hero_slides']['Update'];

export type { HeroButtonActionEnum, HeroSlideStatusEnum };

export interface HeroSlideFilters {
  search?: string;
  status?: HeroSlideStatusEnum | 'ALL';
}

export interface HeroSlideFormValues {
  // Trilingual Content
  title_en: string;
  title_ar: string;
  title_ku: string;

  subtitle_en: string;
  subtitle_ar: string;
  subtitle_ku: string;

  description_en: string;
  description_ar: string;
  description_ku: string;

  // Images
  image_url: string;
  mobile_image_url: string;

  // Primary Button
  button_text_en: string;
  button_text_ar: string;
  button_text_ku: string;
  button_action: HeroButtonActionEnum;
  button_target_id: string;
  button_url: string;

  // Secondary Button
  secondary_button_text_en: string;
  secondary_button_text_ar: string;
  secondary_button_text_ku: string;
  secondary_button_action: HeroButtonActionEnum;
  secondary_button_target_id: string;
  secondary_button_url: string;

  // Status & Scheduling
  status: HeroSlideStatusEnum;
  display_order: number;
  start_at: string;
  end_at: string;
}

export interface HeroCarouselStats {
  totalSlides: number;
  activeSlides: number;
  scheduledSlides: number;
  draftSlides: number;
  inactiveSlides: number;
  expiredSlides: number;
  totalImpressions: number;
  totalClicks: number;
  averageCtr: number;
}
