import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Archive,
  CheckCircle2,
  Copy,
  Edit,
  Eye,
  Heart,
  MessageSquare,
  MoreVertical,
  Plus,
  Search,
  Tag,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import {
  useDuplicateCarListing,
  useShowroomInventory,
  useUpdateCarStatus,
} from '@/features/cars/useCars';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import type { DealerInventoryTab } from '@/services/cars.service';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarWithMedia } from '@/types/car';
import type { ListingStatusEnum } from '@/types/database.types';
import { formatCurrency, formatNumber } from '@/utils/currency';

const STATUS_TABS: { label: string; value: DealerInventoryTab }[] = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Reserved', value: 'reserved' },
  { label: 'Sold', value: 'sold' },
  { label: 'Archived', value: 'archived' },
];

export default function DealerVehiclesScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const primaryShowroomId = showroomIdsQuery.data?.[0] ?? null;

  const [tab, setTab] = useState<DealerInventoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCar, setSelectedCar] = useState<CarWithMedia | null>(null);
  const [actionMenuVisible, setActionMenuVisible] = useState(false);

  const inventoryQuery = useShowroomInventory(primaryShowroomId, tab);
  const updateStatusMutation = useUpdateCarStatus();
  const duplicateMutation = useDuplicateCarListing();

  const vehicles = (inventoryQuery.data ?? []).filter((v) => {
    if (!searchQuery.trim()) return true;
    return v.title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleAction = (status: ListingStatusEnum) => {
    if (!selectedCar) return;
    updateStatusMutation.mutate(
      { carId: selectedCar.id, status },
      {
        onSuccess: () => {
          toast.success(t('common.save'), `Vehicle marked as ${status}.`);
          setActionMenuVisible(false);
          setSelectedCar(null);
        },
      },
    );
  };

  const handleDuplicate = () => {
    if (!selectedCar || !userId) return;
    duplicateMutation.mutate(
      { carId: selectedCar.id, createdBy: userId },
      {
        onSuccess: () => {
          toast.success(t('common.save'), 'Listing duplicated as draft.');
          setActionMenuVisible(false);
          setSelectedCar(null);
        },
      },
    );
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'PUBLISHED':
        return 'default';
      case 'PENDING_REVIEW':
        return 'secondary';
      case 'RESERVED':
        return 'secondary';
      case 'SOLD':
        return 'outline';
      case 'REJECTED':
      case 'SUSPENDED':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <Screen edges={['top']}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <View>
          <Text variant="title" className="font-bold">{t('dealer.inventory.title')}</Text>
          <Text variant="caption">Manage showroom listings and publication status</Text>
        </View>

        <Button
          size="sm"
          onPress={() => router.push('/(dealer)/cars/create')}
          className="flex-row items-center gap-1"
        >
          <Plus size={16} color="#FFFFFF" />
          <Text className="text-white font-semibold text-xs">{t('dealer.inventory.addVehicle')}</Text>
        </Button>
      </View>

      {/* Search Input */}
      <View className="px-4 py-2">
        <View className="flex-row items-center rounded-xl border border-border bg-card px-3 py-2">
          <Search size={16} color={mutedColor} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search inventory by title or model..."
            className="flex-1 ml-2 text-foreground font-medium text-sm"
            placeholderTextColor={mutedColor}
          />
        </View>
      </View>

      {/* Horizontal Status Filter Tabs */}
      <View className="px-4 my-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {STATUS_TABS.map((st) => (
            <TouchableOpacity
              key={st.value}
              onPress={() => setTab(st.value)}
              className={`px-3.5 py-1.5 rounded-full border ${
                tab === st.value
                  ? 'bg-primary border-primary'
                  : 'bg-card border-border'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  tab === st.value ? 'text-white' : 'text-foreground'
                }`}
              >
                {t(`dealer.inventory.tabs.${st.value}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Vehicles Inventory List */}
      <View className="flex-1 px-4 pt-2">
        {inventoryQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : vehicles.length === 0 ? (
          <EmptyState
            title={t('dealer.inventory.emptyTitle')}
            description={t('dealer.inventory.emptyDescription')}
            actionLabel={t('dealer.inventory.addVehicle')}
            onAction={() => router.push('/(dealer)/cars/create')}
          />
        ) : (
          <FlatList
            data={vehicles}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-16"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={inventoryQuery.isRefetching}
                onRefresh={() => inventoryQuery.refetch()}
              />
            }
            renderItem={({ item }) => {
              const cover = item.images?.find((img) => img.is_cover)?.storage_path || item.images?.[0]?.storage_path;
              const imageUrl = cover
                ? getPublicUrl('car-images', cover)
                : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

              return (
                <Card className="p-3 gap-2.5">
                  <View className="flex-row items-center gap-3">
                    <Image source={{ uri: imageUrl }} style={{ width: 80, height: 60, borderRadius: 8 }} contentFit="cover" />
                    <View className="flex-1 gap-0.5">
                      <View className="flex-row items-center justify-between">
                        <Text className="font-bold text-base flex-1 pr-2" numberOfLines={1}>
                          {item.title}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setSelectedCar(item);
                            setActionMenuVisible(true);
                          }}
                          className="p-1"
                        >
                          <MoreVertical size={18} color={mutedColor} />
                        </TouchableOpacity>
                      </View>

                      <Text className="text-primary font-bold text-sm">
                        {formatCurrency(item.price_amount, item.price_currency, language)}
                      </Text>

                      <View className="flex-row items-center gap-2 pt-0.5">
                        <Badge variant={getStatusBadgeVariant(item.status)} label={item.status} />
                        <Text variant="caption">{item.year} • {formatNumber(item.mileage_km, language)} km</Text>
                      </View>
                    </View>
                  </View>

                  {/* Metrics & Quick Actions Footer */}
                  <View className="flex-row items-center justify-between pt-2 border-t border-border mt-1">
                    <View className="flex-row items-center gap-3">
                      <View className="flex-row items-center gap-1">
                        <Eye size={13} color={mutedColor} />
                        <Text variant="caption">{item.view_count || 0}</Text>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <Heart size={13} color={mutedColor} />
                        <Text variant="caption">{item.favorite_count || 0}</Text>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <MessageSquare size={13} color={mutedColor} />
                        <Text variant="caption">{item.inquiry_count || 0}</Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5"
                        label="View"
                        onPress={() => router.push(`/(dealer)/cars/${item.id}`)}
                      />
                    </View>
                  </View>
                </Card>
              );
            }}
          />
        )}
      </View>

      {/* Quick Action Modal */}
      <Modal visible={actionMenuVisible} transparent animationType="fade">
        <Pressable
          onPress={() => setActionMenuVisible(false)}
          className="flex-1 bg-black/50 justify-end p-4"
        >
          <Card className="p-4 gap-2 mb-6">
            <Text variant="heading" className="font-bold mb-2">{selectedCar?.title}</Text>

            <TouchableOpacity
              onPress={() => {
                setActionMenuVisible(false);
                if (selectedCar) router.push(`/(dealer)/cars/${selectedCar.id}`);
              }}
              className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
            >
              <Eye size={18} color={primaryColor} />
              <Text className="font-medium">{t('dealer.inventory.actions.view')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleDuplicate}
              className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
            >
              <Copy size={18} color="#3B82F6" />
              <Text className="font-medium">{t('dealer.inventory.actions.duplicate')}</Text>
            </TouchableOpacity>

            {selectedCar?.status !== 'PUBLISHED' && selectedCar?.status !== 'APPROVED' && (
              <TouchableOpacity
                onPress={() => handleAction('PENDING_REVIEW')}
                className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
              >
                <CheckCircle2 size={18} color="#10B981" />
                <Text className="font-medium">{t('dealer.inventory.actions.submitReview')}</Text>
              </TouchableOpacity>
            )}

            {selectedCar?.status !== 'RESERVED' && (
              <TouchableOpacity
                onPress={() => handleAction('RESERVED')}
                className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
              >
                <Tag size={18} color="#F59E0B" />
                <Text className="font-medium">{t('dealer.inventory.actions.markReserved')}</Text>
              </TouchableOpacity>
            )}

            {selectedCar?.status !== 'SOLD' && (
              <TouchableOpacity
                onPress={() => handleAction('SOLD')}
                className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
              >
                <CheckCircle2 size={18} color="#10B981" />
                <Text className="font-medium">{t('dealer.inventory.actions.markSold')}</Text>
              </TouchableOpacity>
            )}

            {selectedCar?.status !== 'ARCHIVED' ? (
              <TouchableOpacity
                onPress={() => handleAction('ARCHIVED')}
                className="flex-row items-center gap-3 p-3 rounded-lg bg-destructive/10"
              >
                <Archive size={18} color="#EF4444" />
                <Text className="font-medium text-destructive">{t('dealer.inventory.actions.archive')}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => handleAction('DRAFT')}
                className="flex-row items-center gap-3 p-3 rounded-lg bg-muted/40"
              >
                <Archive size={18} color={primaryColor} />
                <Text className="font-medium">{t('dealer.inventory.actions.unarchive')}</Text>
              </TouchableOpacity>
            )}
          </Card>
        </Pressable>
      </Modal>
    </Screen>
  );
}
