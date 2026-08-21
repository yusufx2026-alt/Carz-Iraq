<<<<<<< HEAD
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
=======
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Eye, Heart, Images, MapPin, MessageSquare, Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { VehicleGallery } from '@/components/cars/vehicle-gallery';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { PriceBadge } from '@/components/ui/price-badge';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import type { ListingStatus } from '@/constants/statuses';
import { useCar } from '@/features/cars/useCars';
import { useDeleteCar, useUpdateCarStatus } from '@/features/cars/useDealerCars';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatNumber } from '@/utils/currency';
import { toAppError } from '@/utils/errors';

type StatusActionKey =
  | 'submitForReview'
  | 'withdraw'
  | 'publish'
  | 'archive'
  | 'markReserved'
  | 'markSold'
  | 'markAvailable'
  | 'relist';

interface StatusAction {
  key: StatusActionKey;
  nextStatus: ListingStatus;
  variant: 'default' | 'outline';
}

function getStatusActions(status: ListingStatus): StatusAction[] {
  switch (status) {
    case 'DRAFT':
      return [{ key: 'submitForReview', nextStatus: 'PENDING_REVIEW', variant: 'default' }];
    case 'PENDING_REVIEW':
      return [{ key: 'withdraw', nextStatus: 'DRAFT', variant: 'outline' }];
    case 'APPROVED':
      return [
        { key: 'publish', nextStatus: 'PUBLISHED', variant: 'default' },
        { key: 'archive', nextStatus: 'ARCHIVED', variant: 'outline' },
      ];
    case 'PUBLISHED':
      return [
        { key: 'markReserved', nextStatus: 'RESERVED', variant: 'outline' },
        { key: 'markSold', nextStatus: 'SOLD', variant: 'default' },
        { key: 'archive', nextStatus: 'ARCHIVED', variant: 'outline' },
      ];
    case 'RESERVED':
      return [
        { key: 'markAvailable', nextStatus: 'PUBLISHED', variant: 'outline' },
        { key: 'markSold', nextStatus: 'SOLD', variant: 'default' },
        { key: 'archive', nextStatus: 'ARCHIVED', variant: 'outline' },
      ];
    case 'SOLD':
      return [{ key: 'archive', nextStatus: 'ARCHIVED', variant: 'outline' }];
    case 'ARCHIVED':
      return [{ key: 'relist', nextStatus: 'DRAFT', variant: 'default' }];
    case 'REJECTED':
    case 'SUSPENDED':
      return [];
  }
}

const EDITABLE_STATUSES: ListingStatus[] = [
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'RESERVED',
];
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

export default function DealerCarDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
<<<<<<< HEAD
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
=======
  const carQuery = useCar(id);
  const language = useLocaleStore((state) => state.language);
  const mutedColor = useThemeColor('mutedForeground');
  const [deleteVisible, setDeleteVisible] = useState(false);

  const updateStatusMutation = useUpdateCarStatus(id);
  const deleteMutation = useDeleteCar();

  const changeStatus = (nextStatus: ListingStatus) => {
    updateStatusMutation.mutate(nextStatus, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const editAndResubmit = () => {
    updateStatusMutation.mutate('DRAFT', {
      onSuccess: () => router.push(`/(dealer)/cars/${id}/edit`),
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const confirmDelete = () => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        setDeleteVisible(false);
        router.back();
      },
      onError: (error) => {
        setDeleteVisible(false);
        toast.error(t('errors.title'), toAppError(error).message);
      },
    });
  };

  return (
    <Screen edges={['bottom']}>
      <QueryBoundary query={carQuery}>
        {(car) => (
          <>
            <Stack.Screen options={{ headerShown: true, title: car.title }} />
            <ScrollView className="flex-1" contentContainerClassName="gap-4 pb-6">
              <VehicleGallery images={car.images} />

              <View className="gap-1">
                <View className="flex-row items-start justify-between gap-2">
                  <Text variant="title" className="flex-1">
                    {car.title}
                  </Text>
                  <StatusBadge domain="listing" status={car.status} />
                </View>
                <PriceBadge
                  amount={car.price_amount}
                  currency={car.price_currency}
                  variant="secondary"
                  className="self-start"
                />
              </View>

              {car.status === 'REJECTED' && car.rejection_reason && (
                <Alert
                  variant="destructive"
                  title={t('dealerCars.detail.rejectedTitle')}
                  description={car.rejection_reason}
                />
              )}
              {car.status === 'SUSPENDED' && (
                <Alert
                  variant="destructive"
                  title={t('dealerCars.detail.suspendedTitle')}
                  description={t('dealerCars.detail.suspendedDescription')}
                />
              )}

              <View className="flex-row items-center gap-4 rounded-md border border-border p-3">
                <View className="flex-row items-center gap-1.5">
                  <Eye size={16} color={mutedColor} />
                  <Text variant="caption">
                    {t('dealerCars.detail.views', {
                      value: formatNumber(car.view_count, language),
                    })}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Heart size={16} color={mutedColor} />
                  <Text variant="caption">
                    {t('dealerCars.detail.saves', {
                      value: formatNumber(car.favorite_count, language),
                    })}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <MessageSquare size={16} color={mutedColor} />
                  <Text variant="caption">
                    {t('dealerCars.detail.inquiries', {
                      value: formatNumber(car.inquiry_count, language),
                    })}
                  </Text>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2">
                <Badge variant="secondary" label={String(car.year)} />
                <Badge variant="secondary" label={`${formatNumber(car.mileage_km, language)} km`} />
                {car.transmission && (
                  <Badge variant="secondary" label={t(`transmissionTypes.${car.transmission}`)} />
                )}
                {car.fuel_type && (
                  <Badge variant="secondary" label={t(`fuelTypes.${car.fuel_type}`)} />
                )}
                {car.body_type && (
                  <Badge variant="secondary" label={t(`bodyTypes.${car.body_type}`)} />
                )}
                <Badge variant="secondary" label={t(`car.condition_.${car.condition}`)} />
              </View>

              {car.description && (
                <>
                  <Separator />
                  <Text>{car.description}</Text>
                </>
              )}

              {car.features.length > 0 && (
                <>
                  <Separator />
                  <View className="gap-2">
                    <Text variant="heading">{t('car.features')}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {car.features.map((feature) => (
                        <Badge
                          key={feature.id}
                          variant="outline"
                          label={language === 'ar' ? feature.name_ar : feature.name_en}
                        />
                      ))}
                    </View>
                  </View>
                </>
              )}

              {car.branch && (
                <>
                  <Separator />
                  <View className="flex-row items-center gap-2">
                    <MapPin size={16} color={mutedColor} />
                    <Text variant="caption">
                      {t(`governorates.${car.branch.governorate}`, car.branch.governorate)}
                      {' -- '}
                      {car.branch.address_line}
                    </Text>
                  </View>
                </>
              )}

              <Separator />
              <View className="flex-row gap-3">
                <Button
                  variant="outline"
                  onPress={() => router.push(`/(dealer)/cars/${id}/images`)}
                  className="flex-1"
                >
                  <Images size={16} color={mutedColor} />
                  <Text className="font-semibold">{t('dealerCars.detail.managePhotos')}</Text>
                </Button>
                {EDITABLE_STATUSES.includes(car.status) && (
                  <Button
                    variant="outline"
                    onPress={() => router.push(`/(dealer)/cars/${id}/edit`)}
                    className="flex-1"
                  >
                    <Pencil size={16} color={mutedColor} />
                    <Text className="font-semibold">{t('common.edit')}</Text>
                  </Button>
                )}
              </View>

              {car.status === 'REJECTED' && (
                <Button label={t('dealerCars.actions.editAndResubmit')} onPress={editAndResubmit} />
              )}

              {getStatusActions(car.status).map((action) => (
                <Button
                  key={action.key}
                  variant={action.variant}
                  label={t(`dealerCars.actions.${action.key}`)}
                  onPress={() => changeStatus(action.nextStatus)}
                  loading={
                    updateStatusMutation.isPending &&
                    updateStatusMutation.variables === action.nextStatus
                  }
                />
              ))}

              {car.status === 'DRAFT' && (
                <Button
                  variant="destructive"
                  onPress={() => setDeleteVisible(true)}
                  accessibilityLabel={t('dealerCars.actions.deleteDraft')}
                >
                  <Trash2 size={16} color="white" />
                  <Text className="font-semibold text-destructive-foreground">
                    {t('dealerCars.actions.deleteDraft')}
                  </Text>
                </Button>
              )}
            </ScrollView>

            <ConfirmationDialog
              visible={deleteVisible}
              onClose={() => setDeleteVisible(false)}
              onConfirm={confirmDelete}
              title={t('dealerCars.actions.deleteDraftConfirmTitle')}
              description={t('dealerCars.actions.deleteDraftConfirmBody')}
              confirmLabel={t('common.delete')}
              destructive
              loading={deleteMutation.isPending}
            />
          </>
        )}
      </QueryBoundary>
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
