import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Car,
  ChevronRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dimensions,
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  TouchableOpacity,
  View,
} from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import {
  useActiveHeroSlides,
  useRecordHeroEvent,
} from '@/features/heroCarousel/useHeroCarousel';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { ActiveHeroSlide } from '@/services/heroCarousel.service';
import { useLocaleStore } from '@/stores/localeStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAROUSEL_WIDTH = SCREEN_WIDTH - 32; // 16px horizontal margin
const CAROUSEL_HEIGHT = 220;

export function HeroCarousel() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const isRtl = useLocaleStore((state) => state.isRtl);
  const primaryColor = useThemeColor('primary');

  const slidesQuery = useActiveHeroSlides();
  const recordEventMutation = useRecordHeroEvent();
  const slides = slidesQuery.data ?? [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const trackedImpressions = useRef<Set<string>>(new Set());

  // Auto-play timer (5 seconds)
  useEffect(() => {
    if (slides.length <= 1 || isInteracting) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slides.length;
        flatListRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 5000);

    return () => clearInterval(timer);
  }, [slides.length, isInteracting]);

  // Track impression for current active slide
  useEffect(() => {
    if (slides.length > 0 && slides[activeIndex]) {
      const slideId = slides[activeIndex].id;
      if (!trackedImpressions.current.has(slideId)) {
        trackedImpressions.current.add(slideId);
        recordEventMutation.mutate({
          slideId,
          eventType: 'IMPRESSION',
          userId,
        });
      }
    }
  }, [activeIndex, slides, userId]);

  const handleAction = (slide: ActiveHeroSlide, isSecondary = false) => {
    const action = isSecondary ? slide.secondary_button_action : slide.button_action;
    const targetId = isSecondary ? slide.secondary_button_target_id : slide.button_target_id;
    const url = isSecondary ? slide.secondary_button_url : slide.button_url;

    // Track click event
    recordEventMutation.mutate({
      slideId: slide.id,
      eventType: 'CLICK',
      userId,
    });

    switch (action) {
      case 'VIEW_VEHICLE':
        if (targetId) router.push(`/(customer)/cars/${targetId}`);
        break;
      case 'VIEW_SHOWROOM':
        if (targetId) router.push(`/(customer)/showrooms/${targetId}`);
        break;
      case 'VIEW_BRAND':
        router.push(`/(customer)/(tabs)/explore`);
        break;
      case 'VIEW_SEARCH':
      case 'VIEW_COLLECTION':
        router.push('/(customer)/(tabs)/explore');
        break;
      case 'OPEN_URL':
        if (url) Linking.openURL(url).catch(() => {});
        break;
      default:
        router.push('/(customer)/(tabs)/explore');
        break;
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / CAROUSEL_WIDTH);
    if (index !== activeIndex && index >= 0 && index < slides.length) {
      setActiveIndex(index);
    }
  };

  // Fallback branded banner when no slides are configured
  if (slides.length === 0) {
    return (
      <Card className="mx-4 overflow-hidden rounded-3xl border-0 bg-card shadow-md">
        <View className="relative h-[180px] w-full justify-end p-5">
          <View className="absolute inset-0 bg-gradient-to-tr from-background via-card to-card" />
          <View className="relative z-10 gap-2">
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={14} color="#FBBF24" />
              <Text className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {"Iraq's Premier Marketplace"}
              </Text>
            </View>
            <Text className="text-xl font-black text-foreground">Find Your Perfect Vehicle</Text>
            <Text className="text-xs text-muted-foreground">
              Browse verified dealership listings across Baghdad, Erbil, and Basra.
            </Text>

            <Button
              variant="gradient"
              size="sm"
              onPress={() => router.push('/(customer)/(tabs)/explore')}
              className="mt-1 self-start"
            >
              <Text className="text-xs font-bold text-white">{t('nav.explore')}</Text>
              {isRtl ? (
                <ArrowLeft size={14} color="#FFFFFF" />
              ) : (
                <ArrowRight size={14} color="#FFFFFF" />
              )}
            </Button>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <View className="my-1">
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={CAROUSEL_WIDTH}
        decelerationRate="fast"
        onScroll={handleScroll}
        onTouchStart={() => setIsInteracting(true)}
        onTouchEnd={() => setIsInteracting(false)}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        renderItem={({ item }) => {
          const imageUrl = item.mobile_image_url || item.image_url;

          return (
            <Card
              style={{ width: CAROUSEL_WIDTH, height: CAROUSEL_HEIGHT }}
              className="mr-3 overflow-hidden rounded-[28px] border border-white/10 bg-card shadow-lg"
            >
              {/* Background Image */}
              <Image
                source={{ uri: imageUrl }}
                style={{ position: 'absolute', width: '100%', height: '100%' }}
                contentFit="cover"
              />

              {/* Gradient Overlay */}
              <View className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

              {/* Content Box */}
              <View className="relative z-10 flex-1 justify-end p-5 gap-1.5">
                {item.subtitle && (
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {item.subtitle}
                  </Text>
                )}

                <Text className="text-xl font-black text-white leading-tight" numberOfLines={2}>
                  {item.title}
                </Text>

                {item.description && (
                  <Text className="text-xs text-slate-200 leading-4" numberOfLines={1}>
                    {item.description}
                  </Text>
                )}

                {/* Action Buttons */}
                <View className="flex-row items-center gap-2 pt-2">
                  {item.button_text && item.button_action !== 'NONE' && (
                    <TouchableOpacity
                      onPress={() => handleAction(item, false)}
                      className="flex-row items-center gap-1.5 rounded-full bg-primary px-4 py-2 shadow-sm"
                      activeOpacity={0.8}
                    >
                      <Text className="text-xs font-bold text-white">{item.button_text}</Text>
                      {isRtl ? (
                        <ArrowLeft size={13} color="#FFFFFF" />
                      ) : (
                        <ArrowRight size={13} color="#FFFFFF" />
                      )}
                    </TouchableOpacity>
                  )}

                  {item.secondary_button_text && item.secondary_button_action !== 'NONE' && (
                    <TouchableOpacity
                      onPress={() => handleAction(item, true)}
                      className="rounded-full border border-white/30 bg-white/10 px-3.5 py-2"
                      activeOpacity={0.8}
                    >
                      <Text className="text-xs font-semibold text-white">
                        {item.secondary_button_text}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Pagination Dots (overlaid on the image, modern-carousel style) */}
              {slides.length > 1 && (
                <View className="absolute bottom-4 right-4 z-10 flex-row items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1.5">
                  {slides.map((slide, idx) => (
                    <View
                      key={slide.id}
                      className={`h-1.5 rounded-full ${
                        activeIndex === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/40'
                      }`}
                    />
                  ))}
                </View>
              )}
            </Card>
          );
        }}
      />
    </View>
  );
}
