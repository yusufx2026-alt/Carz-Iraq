import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
<<<<<<< HEAD
import {
  Building2,
  Calendar,
  Car,
  ChevronRight,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Linking,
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
import { useAuth } from '@/features/auth/useAuth';
import { useShowroomInventory } from '@/features/cars/useCars';
import {
  useShowroomBranches,
  useShowroomDetails,
} from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useAuthModalStore } from '@/stores/authModalStore';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency, formatNumber } from '@/utils/currency';

export default function CustomerShowroomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomQuery = useShowroomDetails(id);
  const branchesQuery = useShowroomBranches(id);
  const inventoryQuery = useShowroomInventory(id, 'approved');

  const showroom = showroomQuery.data;
  const branches = branchesQuery.data ?? [];
  const inventory = inventoryQuery.data ?? [];

  const handleCall = () => {
    if (showroom?.phone) {
      Linking.openURL(`tel:${showroom.phone}`).catch(() => {
        toast.info('Phone', showroom.phone ?? '');
      });
    }
  };

  const handleWhatsApp = () => {
    const num = showroom?.whatsapp_number || showroom?.phone;
    if (num) {
      const clean = num.replace(/\D/g, '');
      Linking.openURL(`https://wa.me/${clean}`).catch(() => {
        toast.info('WhatsApp', num);
      });
    }
  };

  if (showroomQuery.isLoading) {
    return (
      <Screen edges={['bottom']}>
        <Stack.Screen options={{ headerShown: true, title: 'Showroom' }} />
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      </Screen>
    );
  }

  if (!showroom) {
    return (
      <Screen edges={['bottom']}>
        <Stack.Screen options={{ headerShown: true, title: 'Not Found' }} />
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-destructive font-bold text-base">Showroom not found.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: showroom.name,
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
        {/* Cover & Brand Header */}
        <Card className="overflow-hidden p-0">
          <View className="relative h-40 w-full bg-slate-800">
            {showroom.cover_image_url ? (
              <Image source={{ uri: showroom.cover_image_url }} style={{ flex: 1 }} contentFit="cover" />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Store size={36} color="#64748B" />
              </View>
            )}

            <View className="absolute bottom-2 left-4 h-16 w-16 rounded-2xl bg-card border-2 border-card overflow-hidden shadow-md items-center justify-center">
              {showroom.logo_url ? (
                <Image source={{ uri: showroom.logo_url }} style={{ width: 64, height: 64 }} contentFit="cover" />
              ) : (
                <Store size={24} color={primaryColor} />
              )}
            </View>
          </View>

          <View className="p-4 pt-3 gap-2">
            <View className="flex-row items-center justify-between">
              <Text variant="title" className="font-bold">{showroom.name}</Text>
              <Badge variant="default" label="Verified Dealership" />
            </View>

            <View className="flex-row items-center gap-2">
              <View className="flex-row items-center gap-1">
                <Star size={15} color="#FBBF24" fill="#FBBF24" />
                <Text className="font-bold text-sm">{showroom.rating_average || '5.0'}</Text>
              </View>
              <Text variant="caption">({showroom.rating_count || 0} reviews)</Text>
            </View>

            {showroom.description && (
              <Text className="text-xs text-foreground/80 leading-5 mt-1">
                {showroom.description}
              </Text>
            )}

            {/* Contact Actions */}
            <View className="flex-row gap-2 mt-2">
              {showroom.phone && (
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 flex-row items-center justify-center gap-1.5"
                  onPress={handleCall}
                >
                  <Phone size={14} color={primaryColor} />
                  <Text className="text-primary font-semibold text-xs">{t('common.call', 'Call')}</Text>
                </Button>
              )}

              {(showroom.whatsapp_number || showroom.phone) && (
                <Button
                  size="sm"
                  variant="default"
                  className="flex-1 flex-row items-center justify-center gap-1.5 bg-emerald-600 active:bg-emerald-700"
                  onPress={handleWhatsApp}
                >
                  <Phone size={14} color="#FFFFFF" />
                  <Text className="text-white font-semibold text-xs">WhatsApp</Text>
                </Button>
              )}
            </View>
          </View>
        </Card>

        {/* Branches */}
        {branches.length > 0 && (
          <Card className="p-4 gap-3">
            <Text variant="heading" className="font-bold">Dealership Locations</Text>
            <View className="gap-2">
              {branches.map((b) => (
                <View key={b.id} className="p-2.5 rounded-xl bg-muted/40 border border-border/50 gap-1">
                  <Text className="font-bold text-sm">{b.name}</Text>
                  <View className="flex-row items-center gap-1.5">
                    <MapPin size={13} color={mutedColor} />
                    <Text variant="caption">{b.governorate} • {b.address_line}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* Inventory Vehicles */}
        <View className="gap-3">
          <Text variant="title" className="font-bold">Available Vehicles ({inventory.length})</Text>

          {inventory.length === 0 ? (
            <Card className="p-6 items-center">
              <Car size={32} color={mutedColor} />
              <Text variant="caption" className="mt-2">No active vehicle listings right now.</Text>
            </Card>
          ) : (
            <View className="gap-3">
              {inventory.map((car) => {
                const cover = car.images?.find((img) => img.is_cover)?.storage_path || car.images?.[0]?.storage_path;
                const imageUrl = cover
                  ? getPublicUrl('car-images', cover)
                  : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

                return (
                  <Pressable
                    key={car.id}
                    onPress={() => router.push(`/(customer)/cars/${car.id}`)}
                  >
                    <Card className="p-3 flex-row items-center gap-3">
                      <Image source={{ uri: imageUrl }} style={{ width: 88, height: 66, borderRadius: 8 }} contentFit="cover" />
                      <View className="flex-1 gap-0.5">
                        <Text className="font-bold text-sm" numberOfLines={1}>{car.title}</Text>
                        <Text className="text-primary font-bold text-sm">
                          {formatCurrency(car.price_amount, car.price_currency, language)}
                        </Text>
                        <Text variant="caption">{car.year} • {formatNumber(car.mileage_km, language)} km</Text>
                      </View>
                      <ChevronRight size={16} color={mutedColor} />
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
=======
import { Mail, MapPin, Phone, Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { QuerySection } from '@/components/common/query-section';
import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { useShowroomVehicles } from '@/features/cars/useCars';
import { useShowroomBranches, useShowroomDetail } from '@/features/showrooms/useShowrooms';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';

export default function ShowroomDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const showroomQuery = useShowroomDetail(id);
  const branchesQuery = useShowroomBranches(id);
  const inventoryQuery = useShowroomVehicles(id);
  const primary = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Screen edges={['bottom']}>
      <QueryBoundary query={showroomQuery}>
        {(showroom) => (
          <>
            <Stack.Screen options={{ headerShown: true, title: '' }} />
            <ScrollView contentContainerClassName="gap-4 pb-10">
              <View className="-mx-4 aspect-[16/9] bg-muted">
                {showroom.cover_image_url && (
                  <Image
                    source={{ uri: getPublicUrl('showroom-images', showroom.cover_image_url) }}
                    style={{ flex: 1 }}
                    contentFit="cover"
                  />
                )}
              </View>

              <View className="flex-row items-center gap-3">
                <Avatar
                  uri={
                    showroom.logo_url ? getPublicUrl('showroom-images', showroom.logo_url) : null
                  }
                  name={showroom.name}
                  size={56}
                />
                <View className="flex-1 gap-1">
                  <Text variant="title">{showroom.name}</Text>
                  <View className="flex-row items-center gap-2">
                    <StatusBadge
                      domain="dealerVerification"
                      status={showroom.dealerVerificationStatus}
                    />
                    {showroom.rating_count > 0 && (
                      <View className="flex-row items-center gap-1">
                        <Star size={14} color={primary} fill={primary} />
                        <Text variant="caption">
                          {showroom.rating_average.toFixed(1)} ({showroom.rating_count})
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {showroom.description && (
                <>
                  <Separator />
                  <View className="gap-1">
                    <Text variant="heading">{t('showroom.about')}</Text>
                    <Text>{showroom.description}</Text>
                  </View>
                </>
              )}

              {(showroom.phone || showroom.whatsapp_number || showroom.email) && (
                <>
                  <Separator />
                  <View className="gap-2">
                    <Text variant="heading">{t('common.contact')}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {showroom.phone && (
                        <Button
                          variant="outline"
                          label={t('common.call')}
                          onPress={() => void Linking.openURL(`tel:${showroom.phone}`)}
                        >
                          <Phone size={16} color={primary} />
                          <Text className="font-semibold text-foreground">{t('common.call')}</Text>
                        </Button>
                      )}
                      {showroom.whatsapp_number && (
                        <Button
                          variant="outline"
                          label={t('common.whatsapp')}
                          onPress={() =>
                            void Linking.openURL(
                              `https://wa.me/${showroom.whatsapp_number?.replace(/\D/g, '')}`,
                            )
                          }
                        />
                      )}
                      {showroom.email && (
                        <Button
                          variant="outline"
                          onPress={() => void Linking.openURL(`mailto:${showroom.email}`)}
                        >
                          <Mail size={16} color={primary} />
                          <Text className="font-semibold text-foreground">{t('common.email')}</Text>
                        </Button>
                      )}
                    </View>
                  </View>
                </>
              )}

              {branchesQuery.data && branchesQuery.data.length > 0 && (
                <>
                  <Separator />
                  <View className="gap-2">
                    <Text variant="heading">{t('showroom.branches')}</Text>
                    {branchesQuery.data.map((branch) => (
                      <Card key={branch.id}>
                        <Text variant="label">{branch.name}</Text>
                        <View className="mt-1 flex-row items-center gap-2">
                          <MapPin size={14} color={mutedColor} />
                          <Text variant="caption" className="flex-1">
                            {t(`governorates.${branch.governorate}`, branch.governorate)}
                            {' -- '}
                            {branch.address_line}
                          </Text>
                        </View>
                        {branch.phone && (
                          <View className="mt-1 flex-row items-center gap-2">
                            <Phone size={14} color={mutedColor} />
                            <Text variant="caption">{branch.phone}</Text>
                          </View>
                        )}
                      </Card>
                    ))}
                  </View>
                </>
              )}

              <Separator />
              <QuerySection
                title={t('showroom.vehicles')}
                query={inventoryQuery}
                keyExtractor={(car) => car.id}
                renderItem={(car) => (
                  <View className="w-44">
                    <CarCard
                      car={car}
                      coverImageUrl={car.coverImageUrl}
                      onPress={() => router.push(`/(customer)/cars/${car.id}`)}
                    />
                  </View>
                )}
              />
            </ScrollView>
          </>
        )}
      </QueryBoundary>
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
