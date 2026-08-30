import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import type { CarImage } from '@/types/car';

import { Text } from '../ui/text';

const SCREEN_WIDTH = Dimensions.get('window').width;
// Screen (the shared route wrapper) already applies px-4, so the gallery's
// available width is the screen width minus that padding -- no extra inset
// margin is added here, keeping it flush with the rest of the page content.
const CARD_WIDTH = SCREEN_WIDTH - 32;
const CARD_HEIGHT = Math.round(CARD_WIDTH * (9 / 16));
const MAX_DOTS = 8;

export interface VehicleGalleryProps {
  images: CarImage[];
  /** Rendered top-end, overlaid on the cover image -- the detail screen's favorite/share row. */
  overlayActions?: React.ReactNode;
}

/**
 * Swipeable cover gallery with a counter, tap-to-fullscreen, thumbnail
 * strip, and pinch-zoom -- replaces the single static cover Image the
 * vehicle detail screen used to show. Zoom uses ScrollView's own native
 * maximumZoomScale rather than a gesture library: no pinch-zoom dependency
 * exists anywhere in this app, and RN's built-in zoomable ScrollView needs
 * none for a single-image lightbox.
 *
 * Rendered as an inset, rounded card (not edge-to-edge) so it reads as a
 * compact modern gallery rather than a dominant full-bleed banner.
 */
export function VehicleGallery({ images, overlayActions }: VehicleGalleryProps) {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const foregroundColor = useThemeColor('foreground');

  if (images.length === 0) {
    return (
      <View style={{ height: CARD_HEIGHT }} className="overflow-hidden rounded-3xl bg-muted">
        {overlayActions && (
          <View className="absolute flex-row gap-2" style={{ top: 12, insetInlineEnd: 12 }}>
            {overlayActions}
          </View>
        )}
      </View>
    );
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / CARD_WIDTH);
    setActiveIndex(index);
  };

  return (
    <>
      <View style={{ width: CARD_WIDTH }}>
        <Pressable onPress={() => setFullscreenVisible(true)} accessibilityRole="imagebutton">
          <FlatList
            data={images}
            keyExtractor={(image) => image.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            getItemLayout={(_data, index) => ({
              length: CARD_WIDTH,
              offset: CARD_WIDTH * index,
              index,
            })}
            renderItem={({ item }) => (
              <View
                style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                className="overflow-hidden rounded-3xl bg-muted"
              >
                <Image
                  source={{ uri: getPublicUrl('car-images', item.storage_path) }}
                  style={{ flex: 1 }}
                  contentFit="cover"
                />
              </View>
            )}
          />

          {images.length > 1 && (
            <View
              className="absolute rounded-full bg-black/55 px-2.5 py-1"
              style={{ bottom: 10, insetInlineEnd: 10 }}
            >
              <Text className="text-[11px] font-semibold text-white">
                {activeIndex + 1}/{images.length}
              </Text>
            </View>
          )}

          {images.length > 1 && images.length <= MAX_DOTS && (
            <View
              className="absolute inset-x-0 flex-row items-center justify-center gap-1.5"
              style={{ bottom: 12 }}
            >
              {images.map((image, index) => (
                <View
                  key={image.id}
                  className={`h-1.5 rounded-full ${
                    index === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </View>
          )}
        </Pressable>

        {overlayActions && (
          <View className="absolute flex-row gap-2" style={{ top: 12, insetInlineEnd: 12 }}>
            {overlayActions}
          </View>
        )}

        {images.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 pt-2.5"
          >
            {images.map((image, index) => (
              <Pressable
                key={image.id}
                onPress={() => setActiveIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={t('car.photo', { number: index + 1 })}
              >
                <View
                  className="h-11 w-11 overflow-hidden rounded-xl border-2 bg-muted"
                  style={{ borderColor: index === activeIndex ? foregroundColor : 'transparent' }}
                >
                  <Image
                    source={{ uri: getPublicUrl('car-images', image.storage_path) }}
                    style={{ flex: 1 }}
                    contentFit="cover"
                  />
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <Modal
        visible={fullscreenVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFullscreenVisible(false)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black">
          <Pressable
            onPress={() => setFullscreenVisible(false)}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            className="absolute z-10 rounded-full bg-black/60 p-2"
            style={{ top: insets.top + 8, insetInlineEnd: 16 }}
          >
            <X size={22} color="#fff" />
          </Pressable>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: activeIndex * SCREEN_WIDTH, y: 0 }}
          >
            {images.map((image) => (
              <ScrollView
                key={image.id}
                style={{ width: SCREEN_WIDTH }}
                maximumZoomScale={3}
                minimumZoomScale={1}
                centerContent
              >
                <Image
                  source={{ uri: getPublicUrl('car-images', image.storage_path) }}
                  style={{ width: SCREEN_WIDTH, height: '100%' }}
                  contentFit="contain"
                />
              </ScrollView>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
