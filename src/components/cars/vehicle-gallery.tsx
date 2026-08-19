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

export interface VehicleGalleryProps {
  images: CarImage[];
  /** Rendered top-end, overlaid on the cover image -- the detail screen's favorite/share/compare row. */
  overlayActions?: React.ReactNode;
}

/**
 * Swipeable cover gallery with a counter, tap-to-fullscreen, thumbnail
 * strip, and pinch-zoom -- replaces the single static cover Image the
 * vehicle detail screen used to show. Zoom uses ScrollView's own native
 * maximumZoomScale rather than a gesture library: no pinch-zoom dependency
 * exists anywhere in this app, and RN's built-in zoomable ScrollView needs
 * none for a single-image lightbox.
 */
export function VehicleGallery({ images, overlayActions }: VehicleGalleryProps) {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const foregroundColor = useThemeColor('foreground');

  if (images.length === 0) {
    return (
      <View className="-mx-4 aspect-[16/10] bg-muted">
        {overlayActions && (
          <View className="absolute flex-row gap-2" style={{ top: 16, insetInlineEnd: 16 }}>
            {overlayActions}
          </View>
        )}
      </View>
    );
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  return (
    <View className="-mx-4">
      <Pressable onPress={() => setFullscreenVisible(true)} accessibilityRole="imagebutton">
        <FlatList
          data={images}
          keyExtractor={(image) => image.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          getItemLayout={(_data, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={{ width: SCREEN_WIDTH }} className="aspect-[16/10] bg-muted">
              <Image
                source={{ uri: getPublicUrl('car-images', item.storage_path) }}
                style={{ flex: 1 }}
                contentFit="cover"
              />
            </View>
          )}
        />
        {images.length > 1 && (
          <View className="absolute bottom-3 self-center rounded-full bg-black/60 px-3 py-1">
            <Text className="text-xs font-medium text-white">
              {activeIndex + 1} / {images.length}
            </Text>
          </View>
        )}
      </Pressable>

      {overlayActions && (
        <View className="absolute flex-row gap-2" style={{ top: 16, insetInlineEnd: 16 }}>
          {overlayActions}
        </View>
      )}

      {images.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 px-4 pt-2"
        >
          {images.map((image, index) => (
            <Pressable
              key={image.id}
              onPress={() => setActiveIndex(index)}
              accessibilityRole="button"
              accessibilityLabel={t('car.photo', { number: index + 1 })}
            >
              <View
                className="h-14 w-14 overflow-hidden rounded-md border-2 bg-muted"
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
    </View>
  );
}
