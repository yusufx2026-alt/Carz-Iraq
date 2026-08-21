import {
  Calendar,
  Check,
  Eye,
  Globe,
  Image as ImageIcon,
  Link,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { HeroSlidePreviewModal } from '@/components/hero-carousel/HeroSlidePreviewModal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import {
  useCreateHeroSlide,
  useTargetEntities,
  useUpdateHeroSlide,
  useUploadHeroImage,
} from '@/features/hero-carousel/useHeroCarousel';
import type {
  HeroButtonActionEnum,
  HeroSlide,
  HeroSlideFormValues,
  HeroSlideStatusEnum,
} from '@/types/hero-carousel';

interface HeroSlideFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  slide?: HeroSlide | null;
}

const ACTION_OPTIONS: { value: HeroButtonActionEnum; label: string }[] = [
  { value: 'NONE', label: 'None (No Button)' },
  { value: 'VIEW_VEHICLE', label: 'View Vehicle (Specific Car)' },
  { value: 'VIEW_SHOWROOM', label: 'View Showroom / Dealership' },
  { value: 'VIEW_BRAND', label: 'View Make / Brand Catalog' },
  { value: 'VIEW_SEARCH', label: 'Open Search / Explore' },
  { value: 'VIEW_COLLECTION', label: 'View Featured Collection' },
  { value: 'OPEN_URL', label: 'Open External URL' },
];

const STATUS_OPTIONS: { value: HeroSlideStatusEnum; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active (Live Immediately)' },
  { value: 'SCHEDULED', label: 'Scheduled (Live on Start Date)' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'EXPIRED', label: 'Expired' },
];

export function HeroSlideFormModal({
  isOpen,
  onClose,
  slide,
}: HeroSlideFormModalProps) {
  const { t } = useTranslation();
  const createMutation = useCreateHeroSlide();
  const updateMutation = useUpdateHeroSlide();
  const uploadMutation = useUploadHeroImage();

  // Active Locale Tab for multi-language authoring
  const [activeTab, setActiveTab] = useState<'en' | 'ar' | 'ku'>('en');
  const [previewOpen, setPreviewOpen] = useState(false);

  // Form State
  const [form, setForm] = useState<HeroSlideFormValues>({
    title_en: '',
    title_ar: '',
    title_ku: '',
    subtitle_en: '',
    subtitle_ar: '',
    subtitle_ku: '',
    description_en: '',
    description_ar: '',
    description_ku: '',
    image_url: '',
    mobile_image_url: '',
    button_text_en: '',
    button_text_ar: '',
    button_text_ku: '',
    button_action: 'VIEW_SEARCH',
    button_target_id: '',
    button_url: '',
    secondary_button_text_en: '',
    secondary_button_text_ar: '',
    secondary_button_text_ku: '',
    secondary_button_action: 'NONE',
    secondary_button_target_id: '',
    secondary_button_url: '',
    status: 'ACTIVE',
    display_order: 1,
    start_at: '',
    end_at: '',
  });

  const [searchTargetQuery, setSearchTargetQuery] = useState('');
  const targetEntitiesQuery = useTargetEntities(form.button_action, searchTargetQuery);

  useEffect(() => {
    if (slide) {
      setForm({
        title_en: slide.title_en ?? '',
        title_ar: slide.title_ar ?? '',
        title_ku: slide.title_ku ?? '',
        subtitle_en: slide.subtitle_en ?? '',
        subtitle_ar: slide.subtitle_ar ?? '',
        subtitle_ku: slide.subtitle_ku ?? '',
        description_en: slide.description_en ?? '',
        description_ar: slide.description_ar ?? '',
        description_ku: slide.description_ku ?? '',
        image_url: slide.image_url ?? '',
        mobile_image_url: slide.mobile_image_url ?? '',
        button_text_en: slide.button_text_en ?? '',
        button_text_ar: slide.button_text_ar ?? '',
        button_text_ku: slide.button_text_ku ?? '',
        button_action: slide.button_action ?? 'NONE',
        button_target_id: slide.button_target_id ?? '',
        button_url: slide.button_url ?? '',
        secondary_button_text_en: slide.secondary_button_text_en ?? '',
        secondary_button_text_ar: slide.secondary_button_text_ar ?? '',
        secondary_button_text_ku: slide.secondary_button_text_ku ?? '',
        secondary_button_action: slide.secondary_button_action ?? 'NONE',
        secondary_button_target_id: slide.secondary_button_target_id ?? '',
        secondary_button_url: slide.secondary_button_url ?? '',
        status: slide.status ?? 'DRAFT',
        display_order: slide.display_order ?? 1,
        start_at: slide.start_at ? slide.start_at.slice(0, 16) : '',
        end_at: slide.end_at ? slide.end_at.slice(0, 16) : '',
      });
    } else {
      setForm({
        title_en: '',
        title_ar: '',
        title_ku: '',
        subtitle_en: '',
        subtitle_ar: '',
        subtitle_ku: '',
        description_en: '',
        description_ar: '',
        description_ku: '',
        image_url: '',
        mobile_image_url: '',
        button_text_en: 'Explore Now',
        button_text_ar: 'تصفح الآن',
        button_text_ku: 'گەڕان بکە',
        button_action: 'VIEW_SEARCH',
        button_target_id: '',
        button_url: '',
        secondary_button_text_en: '',
        secondary_button_text_ar: '',
        secondary_button_text_ku: '',
        secondary_button_action: 'NONE',
        secondary_button_target_id: '',
        secondary_button_url: '',
        status: 'ACTIVE',
        display_order: 1,
        start_at: '',
        end_at: '',
      });
    }
  }, [slide, isOpen]);

  const handleFileUpload = async (file: File, target: 'desktop' | 'mobile') => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large', 'Hero banner images should be under 5MB.');
      return;
    }

    try {
      const publicUrl = await uploadMutation.mutateAsync({ file, folder: target });
      if (target === 'desktop') {
        setForm((prev) => ({ ...prev, image_url: publicUrl }));
      } else {
        setForm((prev) => ({ ...prev, mobile_image_url: publicUrl }));
      }
      toast.success('Upload complete', `${target === 'desktop' ? 'Desktop' : 'Mobile'} image uploaded.`);
    } catch (err: any) {
      toast.error('Upload failed', err.message ?? 'Could not upload image.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title_en.trim() || !form.title_ar.trim()) {
      toast.error('Validation Error', 'English and Arabic titles are required.');
      return;
    }

    if (!form.image_url.trim()) {
      toast.error('Validation Error', 'Desktop banner image is required.');
      return;
    }

    const payload = {
      title_en: form.title_en.trim(),
      title_ar: form.title_ar.trim(),
      title_ku: form.title_ku.trim() || null,
      subtitle_en: form.subtitle_en.trim() || null,
      subtitle_ar: form.subtitle_ar.trim() || null,
      subtitle_ku: form.subtitle_ku.trim() || null,
      description_en: form.description_en.trim() || null,
      description_ar: form.description_ar.trim() || null,
      description_ku: form.description_ku.trim() || null,
      image_url: form.image_url.trim(),
      mobile_image_url: form.mobile_image_url.trim() || null,
      button_text_en: form.button_text_en.trim() || null,
      button_text_ar: form.button_text_ar.trim() || null,
      button_text_ku: form.button_text_ku.trim() || null,
      button_action: form.button_action,
      button_target_id: form.button_target_id.trim() || null,
      button_url: form.button_url.trim() || null,
      secondary_button_text_en: form.secondary_button_text_en.trim() || null,
      secondary_button_text_ar: form.secondary_button_text_ar.trim() || null,
      secondary_button_text_ku: form.secondary_button_text_ku.trim() || null,
      secondary_button_action: form.secondary_button_action,
      secondary_button_target_id: form.secondary_button_target_id.trim() || null,
      secondary_button_url: form.secondary_button_url.trim() || null,
      status: form.status,
      display_order: Number(form.display_order) || 1,
      start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
      end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
    };

    if (slide) {
      updateMutation.mutate(
        { id: slide.id, updates: payload },
        {
          onSuccess: () => {
            toast.success('Slide Updated', 'Hero carousel slide updated successfully.');
            onClose();
          },
          onError: (err: any) => {
            toast.error('Update Failed', err.message ?? 'Could not update slide.');
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success('Slide Created', 'Hero carousel slide published successfully.');
          onClose();
        },
        onError: (err: any) => {
          toast.error('Creation Failed', err.message ?? 'Could not create slide.');
        },
      });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title={slide ? 'Edit Hero Carousel Slide' : 'Create Hero Carousel Slide'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Top Bar: Preview Action & Language Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 p-3">
            <div className="flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Localization:
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('en')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  activeTab === 'en' ? 'bg-primary text-white shadow-xs' : 'bg-card text-foreground'
                }`}
              >
                English *
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ar')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  activeTab === 'ar' ? 'bg-primary text-white shadow-xs' : 'bg-card text-foreground'
                }`}
              >
                العربية (Arabic) *
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ku')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  activeTab === 'ku' ? 'bg-primary text-white shadow-xs' : 'bg-card text-foreground'
                }`}
              >
                کوردی (Kurdish)
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Eye className="h-4 w-4 text-primary" />
              Live Preview
            </Button>
          </div>

          {/* Section 1: Localized Content Fields */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeTab === 'en' && (
              <>
                <Input
                  label="Title (English) *"
                  value={form.title_en}
                  onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                  placeholder="e.g. Discover Luxury SUVs in Baghdad"
                  required
                />
                <Input
                  label="Subtitle / Badge (English)"
                  value={form.subtitle_en}
                  onChange={(e) => setForm({ ...form, subtitle_en: e.target.value })}
                  placeholder="e.g. SPECIAL OFFER • LIMITED TIME"
                />
                <div className="md:col-span-2">
                  <Textarea
                    label="Description (English)"
                    value={form.description_en}
                    onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                    placeholder="Short promotional description rendered on the slide overlay..."
                    rows={2}
                  />
                </div>
                <Input
                  label="Primary Button Label (English)"
                  value={form.button_text_en}
                  onChange={(e) => setForm({ ...form, button_text_en: e.target.value })}
                  placeholder="e.g. View Offers"
                />
                <Input
                  label="Secondary Button Label (English)"
                  value={form.secondary_button_text_en}
                  onChange={(e) => setForm({ ...form, secondary_button_text_en: e.target.value })}
                  placeholder="e.g. Contact Dealer"
                />
              </>
            )}

            {activeTab === 'ar' && (
              <>
                <Input
                  label="العنوان (بالعربية) *"
                  value={form.title_ar}
                  onChange={(e) => setForm({ ...form, title_ar: e.target.value })}
                  placeholder="مثال: استكشف أفخم سيارات الدفع الرباعي في بغداد"
                  dir="rtl"
                  required
                />
                <Input
                  label="العنوان الفرعي / الشارة (بالعربية)"
                  value={form.subtitle_ar}
                  onChange={(e) => setForm({ ...form, subtitle_ar: e.target.value })}
                  placeholder="مثال: عرض خاص • لفترة محدودة"
                  dir="rtl"
                />
                <div className="md:col-span-2">
                  <Textarea
                    label="الوصف (بالعربية)"
                    value={form.description_ar}
                    onChange={(e) => setForm({ ...form, description_ar: e.target.value })}
                    placeholder="وصف ترويجي مختصر يظهر على الشريحة..."
                    dir="rtl"
                    rows={2}
                  />
                </div>
                <Input
                  label="نص الزر الرئيسي (بالعربية)"
                  value={form.button_text_ar}
                  onChange={(e) => setForm({ ...form, button_text_ar: e.target.value })}
                  placeholder="مثال: تصفح العروض"
                  dir="rtl"
                />
                <Input
                  label="نص الزر الثانوي (بالعربية)"
                  value={form.secondary_button_text_ar}
                  onChange={(e) => setForm({ ...form, secondary_button_text_ar: e.target.value })}
                  placeholder="مثال: تواصل مع المعرض"
                  dir="rtl"
                />
              </>
            )}

            {activeTab === 'ku' && (
              <>
                <Input
                  label="ناونیشان (کوردی)"
                  value={form.title_ku}
                  onChange={(e) => setForm({ ...form, title_ku: e.target.value })}
                  placeholder="نموونە: باشترین ئۆتۆمبێلەکان لە بەغدا و هەولێر"
                  dir="rtl"
                />
                <Input
                  label="ناونیشانی لاوەکی (کوردی)"
                  value={form.subtitle_ku}
                  onChange={(e) => setForm({ ...form, subtitle_ku: e.target.value })}
                  placeholder="نموونە: پێشنیاری تایبەت"
                  dir="rtl"
                />
                <div className="md:col-span-2">
                  <Textarea
                    label="پێناسە (کوردی)"
                    value={form.description_ku}
                    onChange={(e) => setForm({ ...form, description_ku: e.target.value })}
                    placeholder="پێناسەیەکی کورت بۆ ئەم بەنەرە..."
                    dir="rtl"
                    rows={2}
                  />
                </div>
                <Input
                  label="دەقی دووگمەی سەرەکی (کوردی)"
                  value={form.button_text_ku}
                  onChange={(e) => setForm({ ...form, button_text_ku: e.target.value })}
                  placeholder="نموونە: بینینی ئۆفەرەکان"
                  dir="rtl"
                />
                <Input
                  label="دەقی دووگمەی دووەم (کوردی)"
                  value={form.secondary_button_text_ku}
                  onChange={(e) => setForm({ ...form, secondary_button_text_ku: e.target.value })}
                  placeholder="نموونە: پەیوەندی"
                  dir="rtl"
                />
              </>
            )}
          </div>

          {/* Section 2: Media Assets & Upload */}
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
            <h4 className="text-sm font-bold text-foreground">Media & Visual Assets</h4>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Desktop Image */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-foreground">
                  Desktop Hero Image (16:6) *
                </label>
                <div className="flex flex-col gap-2">
                  {form.image_url ? (
                    <div className="relative h-28 w-full overflow-hidden rounded-xl border border-border">
                      <img src={form.image_url} alt="Desktop" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image_url: '' })}
                        className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-3 hover:bg-muted/60">
                      <UploadCloud className="h-6 w-6 text-primary" />
                      <span className="mt-1 text-xs font-bold text-foreground">Upload Desktop Banner</span>
                      <span className="text-[10px] text-muted-foreground">Rec: 1920x720px • JPG/PNG/WebP</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file, 'desktop');
                        }}
                      />
                    </label>
                  )}
                  <Input
                    placeholder="Or paste direct image URL"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  />
                </div>
              </div>

              {/* Mobile Image */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-foreground">
                  Mobile App Hero Image (4:5 or 4:3)
                </label>
                <div className="flex flex-col gap-2">
                  {form.mobile_image_url ? (
                    <div className="relative h-28 w-full overflow-hidden rounded-xl border border-border">
                      <img src={form.mobile_image_url} alt="Mobile" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, mobile_image_url: '' })}
                        className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-3 hover:bg-muted/60">
                      <UploadCloud className="h-6 w-6 text-primary" />
                      <span className="mt-1 text-xs font-bold text-foreground">Upload Mobile Banner</span>
                      <span className="text-[10px] text-muted-foreground">Rec: 800x1000px • Optimized for Mobile</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file, 'mobile');
                        }}
                      />
                    </label>
                  )}
                  <Input
                    placeholder="Or paste direct mobile image URL"
                    value={form.mobile_image_url}
                    onChange={(e) => setForm({ ...form, mobile_image_url: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Primary Button Action Configuration */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <h4 className="text-sm font-bold text-foreground">Primary Button Navigation Target</h4>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Select
                label="Action Type"
                value={form.button_action}
                onChange={(e) => setForm({ ...form, button_action: e.target.value as HeroButtonActionEnum, button_target_id: '' })}
                options={ACTION_OPTIONS}
              />

              {form.button_action === 'OPEN_URL' && (
                <Input
                  label="Target External URL"
                  value={form.button_url}
                  onChange={(e) => setForm({ ...form, button_url: e.target.value })}
                  placeholder="https://example.com/promotion"
                />
              )}

              {(form.button_action === 'VIEW_VEHICLE' ||
                form.button_action === 'VIEW_SHOWROOM' ||
                form.button_action === 'VIEW_BRAND') && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Select Target{' '}
                    {form.button_action === 'VIEW_VEHICLE'
                      ? 'Vehicle'
                      : form.button_action === 'VIEW_SHOWROOM'
                      ? 'Showroom'
                      : 'Brand'}
                  </label>
                  <Select
                    value={form.button_target_id}
                    onChange={(e) => setForm({ ...form, button_target_id: e.target.value })}
                    options={[
                      { value: '', label: '-- Choose from catalog --' },
                      ...(targetEntitiesQuery.data?.map((item) => ({
                        value: item.id,
                        label: `${item.title}${item.subtitle ? ` (${item.subtitle})` : ''}`,
                      })) ?? []),
                    ]}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Status, Order, & Scheduling */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <h4 className="text-sm font-bold text-foreground">Status & Publishing Schedule</h4>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as HeroSlideStatusEnum })}
                options={STATUS_OPTIONS}
              />

              <Input
                label="Display Order"
                type="number"
                min={1}
                value={String(form.display_order)}
                onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value, 10) || 1 })}
              />

              <Input
                label="Start Date (Optional)"
                type="datetime-local"
                value={form.start_at}
                onChange={(e) => setForm({ ...form, start_at: e.target.value })}
              />

              <Input
                label="End Date (Optional)"
                type="datetime-local"
                value={form.end_at}
                onChange={(e) => setForm({ ...form, end_at: e.target.value })}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="flex items-center gap-2">
              {isSaving && <Spinner className="h-4 w-4 text-white" />}
              {slide ? 'Save Changes' : 'Publish Hero Slide'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Live Preview Modal */}
      <HeroSlidePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        slide={form}
      />
    </>
  );
}
