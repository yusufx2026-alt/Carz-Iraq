import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

export type Brand = Database['public']['Tables']['brands']['Row'];
export type BrandInsert = Pick<Brand, 'name' | 'slug'> & Partial<Brand>;
export type BrandUpdate = Partial<Omit<Brand, 'id' | 'created_at' | 'updated_at'>>;

/**
 * `audit_logs` rows are written exclusively by the `write_audit_log()`
 * SECURITY DEFINER function -- its generated Insert type is intentionally
 * `Record<string, never>` so application code can't construct a valid
 * insert. This narrow local type mirrors the same best-effort, silently
 * no-op'd-on-failure client-side audit write used by the hero-carousel
 * service (src/services/hero-carousel.service.ts).
 */
interface AuditLogInsertBuilder {
  insert: (payload: {
    action: string;
    entity_type: string;
    entity_id: string;
    metadata: Record<string, unknown>;
  }) => Promise<{ error: unknown }>;
}

async function writeAuditLog(
  action: string,
  entityId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  try {
    await (supabase.from('audit_logs') as unknown as AuditLogInsertBuilder).insert({
      action,
      entity_type: 'BRAND',
      entity_id: entityId,
      metadata,
    });
  } catch {
    // Non-blocking
  }
}

export const brandsService = {
  async listBrands(): Promise<Brand[]> {
    const { data, error } = await supabase.from('brands').select('*').order('name');
    if (error) throw error;
    return data ?? [];
  },

  async createBrand(payload: BrandInsert): Promise<Brand> {
    const { data, error } = await supabase.from('brands').insert(payload).select('*').single();
    if (error) throw error;
    await writeAuditLog('BRAND_CREATED', data.id, { name: data.name, slug: data.slug });
    return data;
  },

  async updateBrand(id: string, updates: BrandUpdate): Promise<Brand> {
    const { data, error } = await supabase
      .from('brands')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    await writeAuditLog('BRAND_UPDATED', id, { updates });
    return data;
  },

  /**
   * Hard delete -- brands has no soft-delete/archived state beyond the
   * existing is_active toggle, which BrandFormModal already exposes for
   * "hide without removing". A brand still referenced by models/cars will
   * fail with a foreign-key-violation error (surfaced normally via the
   * mutation's onError), not a silent no-op.
   */
  async deleteBrand(id: string): Promise<void> {
    const { error } = await supabase.from('brands').delete().eq('id', id);
    if (error) throw error;
    await writeAuditLog('BRAND_DELETED', id, {});
  },

  /** Uploads to the public 'brand-logos' bucket and returns the resolved public URL (brands.logo_url is stored as a full URL, not a bucket-relative path -- see BrandCard.tsx on the mobile app). SVG works with no extra config since the bucket has no allowed_mime_types restriction. */
  async uploadBrandLogo(file: File): Promise<string> {
    const fileExt = file.name.split('.').pop() || 'png';
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('brand-logos')
      .upload(fileName, file, { cacheControl: '3600', upsert: true });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('brand-logos').getPublicUrl(fileName);
    return data.publicUrl;
  },
};
