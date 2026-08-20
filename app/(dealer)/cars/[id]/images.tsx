import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, Star, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { MAX_CAR_IMAGES } from '@/constants/app';
import { useCar } from '@/features/cars/useCars';
import {
  useDeleteCarImage,
  useReorderCarImages,
  useSetCoverImage,
  useUploadCarImage,
} from '@/features/cars/useDealerCars';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import type { CarImage } from '@/types/car';
import { toAppError } from '@/utils/errors';

export default function CarImagesScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const carQuery = useCar(id);
  const [pickerBusy, setPickerBusy] = useState(false);
  const destructive = useThemeColor('destructive');
  const warning = useThemeColor('warning');
  const mutedColor = useThemeColor('mutedForeground');

  const uploadMutation = useUploadCarImage(id);
  const deleteMutation = useDeleteCarImage(id);
  const reorderMutation = useReorderCarImages(id);
  const setCoverMutation = useSetCoverImage(id);

  const pickImages = async (images: CarImage[]) => {
    const remaining = MAX_CAR_IMAGES - images.length;
    if (remaining <= 0) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.error(t('common.photoPermissionTitle'), t('common.photoPermissionBody'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.7,
    });
    if (result.canceled) return;

    setPickerBusy(true);
    try {
      let position = images.length;
      for (const asset of result.assets) {
        await uploadMutation.mutateAsync({
          asset: { uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName },
          position,
          isCover: images.length === 0 && position === images.length,
        });
        position += 1;
      }
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    } finally {
      setPickerBusy(false);
    }
  };

  const removeImage = (image: CarImage) => {
    deleteMutation.mutate(
      { imageId: image.id, storagePath: image.storage_path },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  const setCover = (image: CarImage) => {
    setCoverMutation.mutate(image.id, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const move = (images: CarImage[], index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved!);
    reorderMutation.mutate(
      reordered.map((image) => image.id),
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerCars.images.title') }} />
      <QueryBoundary query={carQuery}>
        {(car) => {
          const images = car.images;
          return (
            <ScrollView contentContainerClassName="gap-4 pb-10">
              <Text variant="caption">{t('dealerCars.images.subtitle')}</Text>

              <View className="flex-row flex-wrap gap-3">
                {images.map((image, index) => (
                  <View key={image.id} className="w-[47%] gap-1.5">
                    <View className="aspect-[4/3] overflow-hidden rounded-md bg-muted">
                      <Image
                        source={{ uri: getPublicUrl('car-images', image.storage_path) }}
                        style={{ flex: 1 }}
                        contentFit="cover"
                      />
                      {image.is_cover && (
                        <View className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-1">
                          <Text className="text-xs font-semibold text-white">
                            {t('dealerCars.images.coverLabel')}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Pressable
                        onPress={() => move(images, index, -1)}
                        disabled={index === 0}
                        accessibilityRole="button"
                        accessibilityLabel={t('dealerCars.images.moveLeft')}
                        className={index === 0 ? 'opacity-50' : undefined}
                      >
                        <ChevronLeft size={20} color={mutedColor} />
                      </Pressable>
                      <Pressable
                        onPress={() => setCover(image)}
                        disabled={image.is_cover}
                        accessibilityRole="button"
                        accessibilityLabel={t('dealerCars.images.setCover')}
                      >
                        <Star size={20} color={warning} fill={image.is_cover ? warning : 'none'} />
                      </Pressable>
                      <Pressable
                        onPress={() => removeImage(image)}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.delete')}
                      >
                        <Trash2 size={20} color={destructive} />
                      </Pressable>
                      <Pressable
                        onPress={() => move(images, index, 1)}
                        disabled={index === images.length - 1}
                        accessibilityRole="button"
                        accessibilityLabel={t('dealerCars.images.moveRight')}
                        className={index === images.length - 1 ? 'opacity-50' : undefined}
                      >
                        <ChevronRight size={20} color={mutedColor} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>

              <Button
                variant="outline"
                label={
                  images.length >= MAX_CAR_IMAGES
                    ? t('dealerCars.images.limitReached')
                    : t('dealerCars.images.addButton')
                }
                onPress={() => void pickImages(images)}
                loading={pickerBusy}
                disabled={images.length >= MAX_CAR_IMAGES}
              />
            </ScrollView>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
