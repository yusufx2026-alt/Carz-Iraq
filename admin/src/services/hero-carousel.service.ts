import { supabase } from '@/lib/supabase';
import type {
  HeroButtonActionEnum,
  HeroCarouselStats,
  HeroSlide,
  HeroSlideFilters,
  HeroSlideInsert,
  HeroSlideStatusEnum,
  HeroSlideUpdate,
} from '@/types/hero-carousel';

export interface TargetEntityOption {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
}

/**
 * `audit_logs` rows are written exclusively by the `write_audit_log()`
 * SECURITY DEFINER function (see database.types.ts) -- its generated
 * `Insert` type is intentionally `Record<string, never>` so application
 * code can't construct a valid insert. These best-effort client-side audit
 * writes (silently no-op'd on failure below) predate that lockdown; this
 * narrow local type lets them keep compiling without loosening the real
 * generated `Insert` type.
 */
interface AuditLogInsertBuilder {
  insert: (payload: {
    action: string;
    entity_type: string;
    entity_id: string;
    metadata: Record<string, unknown>;
  }) => Promise<{ error: unknown }>;
}

export const heroCarouselService = {
  /**
   * List all slides with optional filtering
   */
  async listHeroSlides(filters?: HeroSlideFilters): Promise<HeroSlide[]> {
    let query = supabase
      .from('hero_slides')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (filters?.status && filters.status !== 'ALL') {
      query = query.eq('status', filters.status);
    }

    if (filters?.search?.trim()) {
      const s = `%${filters.search.trim()}%`;
      query = query.or(`title_en.ilike.${s},title_ar.ilike.${s},subtitle_en.ilike.${s},subtitle_ar.ilike.${s}`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  },

  /**
   * Get single slide by ID
   */
  async getHeroSlide(id: string): Promise<HeroSlide> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Create new hero slide
   */
  async createHeroSlide(payload: HeroSlideInsert): Promise<HeroSlide> {
    // Determine next display order if not specified
    if (payload.display_order === undefined || payload.display_order <= 0) {
      const { data: maxSlide } = await supabase
        .from('hero_slides')
        .select('display_order')
        .order('display_order', { ascending: false })
        .limit(1)
        .maybeSingle();

      payload.display_order = (maxSlide?.display_order ?? 0) + 1;
    }

    const { data, error } = await supabase
      .from('hero_slides')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw error;

    // Log admin audit action
    try {
      await (supabase.from('audit_logs') as unknown as AuditLogInsertBuilder).insert({
        action: 'HERO_SLIDE_CREATED',
        entity_type: 'HERO_SLIDE',
        entity_id: data.id,
        metadata: { title: data.title_en, status: data.status },
      });
    } catch {
      // Non-blocking audit log
    }

    return data;
  },

  /**
   * Update hero slide
   */
  async updateHeroSlide(id: string, updates: HeroSlideUpdate): Promise<HeroSlide> {
    const { data, error } = await supabase
      .from('hero_slides')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;

    try {
      await (supabase.from('audit_logs') as unknown as AuditLogInsertBuilder).insert({
        action: 'HERO_SLIDE_UPDATED',
        entity_type: 'HERO_SLIDE',
        entity_id: id,
        metadata: { updates },
      });
    } catch {
      // Non-blocking
    }

    return data;
  },

  /**
   * Quick status change (e.g. toggle active/inactive)
   */
  async updateHeroSlideStatus(id: string, status: HeroSlideStatusEnum): Promise<void> {
    const { error } = await supabase
      .from('hero_slides')
      .update({ status })
      .eq('id', id);

    if (error) throw error;

    try {
      await (supabase.from('audit_logs') as unknown as AuditLogInsertBuilder).insert({
        action: 'HERO_SLIDE_STATUS_CHANGED',
        entity_type: 'HERO_SLIDE',
        entity_id: id,
        metadata: { newStatus: status },
      });
    } catch {
      // Non-blocking
    }
  },

  /**
   * Reorder array of slides by ID
   */
  async reorderHeroSlides(slideIds: string[]): Promise<void> {
    // Try calling the database RPC first
    const { error: rpcError } = await supabase.rpc('reorder_hero_slides', {
      p_slide_ids: slideIds,
    });

    if (rpcError) {
      // Fallback sequential update
      for (let i = 0; i < slideIds.length; i++) {
        await supabase
          .from('hero_slides')
          .update({ display_order: i + 1 })
          .eq('id', slideIds[i]!);
      }
    }
  },

  /**
   * Delete or archive hero slide
   */
  async deleteHeroSlide(id: string, forceDelete = false): Promise<void> {
    if (forceDelete) {
      const { error } = await supabase
        .from('hero_slides')
        .delete()
        .eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('hero_slides')
        .update({ status: 'INACTIVE' })
        .eq('id', id);
      if (error) throw error;
    }

    try {
      await (supabase.from('audit_logs') as unknown as AuditLogInsertBuilder).insert({
        action: forceDelete ? 'HERO_SLIDE_DELETED' : 'HERO_SLIDE_ARCHIVED',
        entity_type: 'HERO_SLIDE',
        entity_id: id,
        metadata: { forceDelete },
      });
    } catch {
      // Non-blocking
    }
  },

  /**
   * Upload image file to 'hero-carousel' Supabase storage bucket
   */
  async uploadHeroImage(file: File, folder: 'desktop' | 'mobile' = 'desktop'): Promise<string> {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('hero-carousel')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('hero-carousel')
      .getPublicUrl(fileName);

    return data.publicUrl;
  },

  /**
   * Aggregate statistics
   */
  async getHeroCarouselStats(): Promise<HeroCarouselStats> {
    const { data: slides, error } = await supabase
      .from('hero_slides')
      .select('status, impressions_count, clicks_count');

    if (error) throw error;

    const all = slides ?? [];
    const totalSlides = all.length;
    const activeSlides = all.filter((s) => s.status === 'ACTIVE').length;
    const scheduledSlides = all.filter((s) => s.status === 'SCHEDULED').length;
    const draftSlides = all.filter((s) => s.status === 'DRAFT').length;
    const inactiveSlides = all.filter((s) => s.status === 'INACTIVE').length;
    const expiredSlides = all.filter((s) => s.status === 'EXPIRED').length;

    const totalImpressions = all.reduce((sum, s) => sum + (s.impressions_count || 0), 0);
    const totalClicks = all.reduce((sum, s) => sum + (s.clicks_count || 0), 0);
    const averageCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

    return {
      totalSlides,
      activeSlides,
      scheduledSlides,
      draftSlides,
      inactiveSlides,
      expiredSlides,
      totalImpressions,
      totalClicks,
      averageCtr: parseFloat(averageCtr.toFixed(2)),
    };
  },

  /**
   * Search target entities for button action mapping (Vehicles, Showrooms, Brands)
   */
  async searchTargetEntities(action: HeroButtonActionEnum, query = ''): Promise<TargetEntityOption[]> {
    const q = `%${query.trim()}%`;

    if (action === 'VIEW_VEHICLE') {
      let req = supabase
        .from('cars')
        .select('id, title, price_amount, price_currency')
        .limit(20);
      if (query.trim()) {
        req = req.ilike('title', q);
      }
      const { data } = await req;
      return (
        data?.map((c) => ({
          id: c.id,
          title: c.title,
          subtitle: `${c.price_amount} ${c.price_currency}`,
        })) ?? []
      );
    }

    if (action === 'VIEW_SHOWROOM') {
      let req = supabase
        .from('showrooms')
        .select('id, name, logo_url')
        .limit(20);
      if (query.trim()) {
        req = req.ilike('name', q);
      }
      const { data } = await req;
      return (
        data?.map((s) => ({
          id: s.id,
          title: s.name,
          imageUrl: s.logo_url ?? undefined,
        })) ?? []
      );
    }

    if (action === 'VIEW_BRAND') {
      let req = supabase
        .from('brands')
        .select('id, name, logo_url')
        .limit(20);
      if (query.trim()) {
        req = req.ilike('name', q);
      }
      const { data } = await req;
      return (
        data?.map((b) => ({
          id: b.id,
          title: b.name,
          imageUrl: b.logo_url ?? undefined,
        })) ?? []
      );
    }

    return [];
  },
};
