import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  Archive,
  Calendar,
  CheckCircle,
  Copy,
  DollarSign,
  Edit,
  Eye,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  MessageSquare,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useCar, useDeleteCarListing, useUpdateCarStatus } from '@/features/cars/useCars';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useLocaleStore } from '@/stores/localeStore';
import type { ListingStatusEnum } from '@/types/database.types';
import { formatCurrency, formatNumber } from '@/utils/currency';

export default function DealerCarDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const carQuery = useCar(id);
  const updateStatusMutation = useUpdateCarStatus();
  const deleteMutation = useDeleteCarListing();

  const car = carQuery.data;

  const handleStatusChange = (newStatus: ListingStatusEnum) => {
    if (!id) return;
    updateStatusMutation.mutate(
      { carId: id, status: newStatus },
      {
        onSuccess: () => {
          toast.success(t('common.save'), `Status changed to ${newStatus}`);
        },
      },
    );
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert('Delete Listing', 'Are you sure you want to permanently delete this listing?', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteMutation.mutate(id, {
            onSuccess: () => {
              toast.success(t('common.delete'), 'Listing deleted.');
              router.replace('/(dealer)/(tabs)/vehicles');
            },
          });
        },
      },
    ]);
  };

  if (carQuery.isLoading) {
    return (
      <Screen edges={['bottom']}>
        <Stack.Screen options={{ headerShown: true, title: 'Vehicle' }} />
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      </Screen>
    );
  }

  if (!car) {
    return (
      <Screen edges={['bottom']}>
        <Stack.Screen options={{ headerShown: true, title: 'Not Found' }} />
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-destructive font-bold text-base">Vehicle listing not found.</Text>
        </View>
      </Screen>
    );
  }

  const cover = car.images?.find((img) => img.is_cover)?.storage_path || car.images?.[0]?.storage_path;
  const imageUrl = cover
    ? getPublicUrl('car-images', cover)
    : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=800';

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: car.title,
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
        {/* Cover Photo */}
        <Card className="overflow-hidden p-0">
          <Image source={{ uri: imageUrl }} style={{ width: '100%', height: 220 }} contentFit="cover" />
          <View className="p-4 gap-2">
            <View className="flex-row items-center justify-between">
              <Badge variant="default" label={car.status} />
              <Text variant="caption">ID: #{car.id.slice(0, 8)}</Text>
            </View>
            <Text variant="title" className="font-bold">{car.title}</Text>
            <Text className="text-primary font-bold text-2xl">
              {formatCurrency(car.price_amount, car.price_currency, language)}
              {car.is_negotiable && <Text className="text-xs text-muted-foreground font-normal"> (Negotiable)</Text>}
            </Text>
          </View>
        </Card>

        {/* Analytics & Views Bar */}
        <View className="flex-row gap-2.5">
          <Card className="flex-1 p-3 items-center">
            <Eye size={18} color="#3B82F6" />
            <Text className="font-bold text-base mt-1">{car.view_count || 0}</Text>
            <Text variant="caption">Views</Text>
          </Card>
          <Card className="flex-1 p-3 items-center">
            <Heart size={18} color="#EC4899" />
            <Text className="font-bold text-base mt-1">{car.favorite_count || 0}</Text>
            <Text variant="caption">Favorites</Text>
          </Card>
          <Card className="flex-1 p-3 items-center">
            <MessageSquare size={18} color="#10B981" />
            <Text className="font-bold text-base mt-1">{car.inquiry_count || 0}</Text>
            <Text variant="caption">Inquiries</Text>
          </Card>
        </View>

        {/* Status Actions */}
        <Card className="p-4 gap-2.5">
          <Text variant="heading" className="font-bold">Listing Status Management</Text>
          <View className="flex-row flex-wrap gap-2">
            {car.status !== 'APPROVED' && car.status !== 'PUBLISHED' && (
              <Button
                size="sm"
                className="flex-1 min-w-[45%]"
                label="Submit For Review"
                onPress={() => handleStatusChange('PENDING_REVIEW')}
              />
            )}
            {car.status !== 'RESERVED' && (
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 min-w-[45%]"
                label="Mark Reserved"
                onPress={() => handleStatusChange('RESERVED')}
              />
            )}
            {car.status !== 'SOLD' && (
              <Button
                size="sm"
                variant="outline"
                className="flex-1 min-w-[45%]"
                label="Mark Sold"
                onPress={() => handleStatusChange('SOLD')}
              />
            )}
            {car.status !== 'ARCHIVED' && (
              <Button
                size="sm"
                variant="ghost"
                className="flex-1 min-w-[45%]"
                label="Archive Listing"
                onPress={() => handleStatusChange('ARCHIVED')}
              />
            )}
          </View>
        </Card>

        {/* Specifications */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">Specifications</Text>
          <View className="gap-2">
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Year</Text>
              <Text className="font-semibold text-xs">{car.year}</Text>
            </View>
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Mileage</Text>
              <Text className="font-semibold text-xs">{formatNumber(car.mileage_km, language)} km</Text>
            </View>
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Fuel Type</Text>
              <Text className="font-semibold text-xs">{car.fuel_type}</Text>
            </View>
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Transmission</Text>
              <Text className="font-semibold text-xs">{car.transmission}</Text>
            </View>
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Body Type</Text>
              <Text className="font-semibold text-xs">{car.body_type}</Text>
            </View>
            <View className="flex-row justify-between py-1 border-b border-border">
              <Text className="text-muted-foreground text-xs">Condition</Text>
              <Text className="font-semibold text-xs">{car.condition}</Text>
            </View>
            {car.governorate && (
              <View className="flex-row justify-between py-1">
                <Text className="text-muted-foreground text-xs">Location</Text>
                <Text className="font-semibold text-xs">{car.governorate}</Text>
              </View>
            )}
          </View>
        </Card>

        {/* Delete button */}
        <Button
          variant="destructive"
          label="Delete Listing"
          loading={deleteMutation.isPending}
          onPress={handleDelete}
        />
      </ScrollView>
    </Screen>
  );
}
