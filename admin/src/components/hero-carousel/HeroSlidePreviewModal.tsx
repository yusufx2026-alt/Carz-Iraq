import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Monitor,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import type { HeroSlide, HeroSlideFormValues } from '@/types/hero-carousel';

interface HeroSlidePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  slide: HeroSlide | HeroSlideFormValues;
}

export function HeroSlidePreviewModal({
  isOpen,
  onClose,
  slide,
}: HeroSlidePreviewModalProps) {
  const { t } = useTranslation();
  const [device, setDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [previewLocale, setPreviewLocale] = useState<'en' | 'ar' | 'ku'>('en');

  if (!isOpen) return null;

  const isRtl = previewLocale === 'ar' || previewLocale === 'ku';

  const title =
    previewLocale === 'ar'
      ? slide.title_ar || slide.title_en
      : previewLocale === 'ku'
      ? slide.title_ku || slide.title_en
      : slide.title_en;

  const subtitle =
    previewLocale === 'ar'
      ? slide.subtitle_ar || slide.subtitle_en
      : previewLocale === 'ku'
      ? slide.subtitle_ku || slide.subtitle_en
      : slide.subtitle_en;

  const description =
    previewLocale === 'ar'
      ? slide.description_ar || slide.description_en
      : previewLocale === 'ku'
      ? slide.description_ku || slide.description_en
      : slide.description_en;

  const primaryBtnText =
    previewLocale === 'ar'
      ? slide.button_text_ar || slide.button_text_en
      : previewLocale === 'ku'
      ? slide.button_text_ku || slide.button_text_en
      : slide.button_text_en;

  const secondaryBtnText =
    previewLocale === 'ar'
      ? slide.secondary_button_text_ar || slide.secondary_button_text_en
      : previewLocale === 'ku'
      ? slide.secondary_button_text_ku || slide.secondary_button_text_en
      : slide.secondary_button_text_en;

  const imageUrl =
    device === 'mobile' && slide.mobile_image_url
      ? slide.mobile_image_url
      : slide.image_url ||
        'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=1200';

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Hero Slide Live Preview" size="xl">
      <div className="flex flex-col gap-4">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          {/* Device Toggle */}
          <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                device === 'mobile' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Customer Mobile App (4:5)
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                device === 'desktop' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop / Tablet (16:6)
            </button>
          </div>

          {/* Locale Selector */}
          <div className="flex items-center gap-1.5 rounded-lg bg-muted p-1">
            <Globe className="ml-2 h-3.5 w-3.5 text-muted-foreground" />
            <button
              type="button"
              onClick={() => setPreviewLocale('en')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                previewLocale === 'en' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocale('ar')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                previewLocale === 'ar' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'
              }`}
            >
              العربية (RTL)
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocale('ku')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                previewLocale === 'ku' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'
              }`}
            >
              کوردی (RTL)
            </button>
          </div>
        </div>

        {/* Preview Viewport Container */}
        <div className="flex items-center justify-center rounded-2xl bg-neutral-950 p-6">
          {device === 'mobile' ? (
            /* Mobile Phone Mockup */
            <div className="relative w-full max-w-[340px] rounded-[32px] border-4 border-neutral-800 bg-neutral-900 p-2.5 shadow-2xl">
              {/* Phone Camera Notch */}
              <div className="mx-auto mb-2 h-3.5 w-24 rounded-full bg-neutral-800" />

              {/* Customer Home Carousel Item Simulation */}
              <div
                dir={isRtl ? 'rtl' : 'ltr'}
                className="relative flex h-[380px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-neutral-900"
              >
                {/* Background Image */}
                <img
                  src={imageUrl}
                  alt={title}
                  className="absolute inset-0 h-full w-full object-cover"
                />

                {/* Gradient Overlay for Text Legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/20" />

                {/* Content Overlay */}
                <div className="relative z-10 flex flex-col gap-2 p-4 text-white">
                  {subtitle && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      {subtitle}
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold leading-tight drop-shadow-md">
                    {title || 'Hero Banner Title'}
                  </h3>
                  {description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-neutral-200">
                      {description}
                    </p>
                  )}

                  {/* Buttons */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {primaryBtnText && (
                      <button
                        type="button"
                        className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-lg transition active:scale-95"
                      >
                        {primaryBtnText}
                        {isRtl ? (
                          <ArrowLeft className="h-3 w-3" />
                        ) : (
                          <ArrowRight className="h-3 w-3" />
                        )}
                      </button>
                    )}

                    {secondaryBtnText && (
                      <button
                        type="button"
                        className="rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md"
                      >
                        {secondaryBtnText}
                      </button>
                    )}
                  </div>

                  {/* Carousel Dots Simulation */}
                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <div className="h-1.5 w-5 rounded-full bg-primary" />
                    <div className="h-1.5 w-1.5 rounded-full bg-white/40" />
                    <div className="h-1.5 w-1.5 rounded-full bg-white/40" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Desktop / Web Tablet Banner Mockup */
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              className="relative flex h-[280px] w-full max-w-4xl flex-col justify-end overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl"
            >
              <img
                src={imageUrl}
                alt={title}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

              <div className="relative z-10 flex flex-col gap-2.5 p-6 text-white md:max-w-xl">
                {subtitle && (
                  <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                    {subtitle}
                  </span>
                )}
                <h2 className="text-2xl font-black drop-shadow-md">{title || 'Hero Banner Title'}</h2>
                {description && (
                  <p className="text-xs leading-relaxed text-neutral-300">{description}</p>
                )}

                <div className="mt-2 flex items-center gap-3">
                  {primaryBtnText && (
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-lg transition active:scale-95"
                    >
                      {primaryBtnText}
                      {isRtl ? (
                        <ArrowLeft className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}

                  {secondaryBtnText && (
                    <button
                      type="button"
                      className="rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md"
                    >
                      {secondaryBtnText}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
