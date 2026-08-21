import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  Calendar,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Fuel,
  Gauge,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  User,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  Share,
  TouchableOpacity,
  View,
} from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useCar } from '@/features/cars/useCars';
import {
  useIsFavorite,
  useToggleFavorite,
} from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useGuestStore } from '@/stores/guestStore';
import { formatCurrency } from '@/utils/currency';

const { width } = Dimensions.get('window');

export default function CarDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { userId } = useAuth();

  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  const carQuery = useCar(id);
  const isFavQuery = useIsFavorite(userId, id ?? '');
  const isFavorite = isFavQuery.data ?? false;
  const toggleFavoriteMutation = useToggleFavorite();

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Track recently viewed in guest store
  useEffect(() => {
    if (id) {
      useGuestStore.getState().addRecentlyViewed(id);
    }
  }, [id]);

  const handleToggleFavorite = () => {
    if (!id) return;
    toggleFavoriteMutation.mutate(
      {
        profileId: userId,
        carId: id,
        currentlyFavorite: isFavorite,
      },
      {
        onSuccess: (newFavState) => {
          if (!userId) {
            toast.success(
              newFavState ? 'Saved to Device' : 'Removed from Saved',
              newFavState
                ? 'Saved locally to your device. Sign in anytime to sync across devices.'
                : 'Vehicle removed from your saved list.',
            );
          }
        },
      },
    );
  };

  const handleCall = (phone?: string | null) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        toast.info('Phone', phone);
      });
    } else {
      toast.info('Contact', 'No phone number available.');
    }
  };

  const handleWhatsApp = (phone?: string | null) => {
    if (phone) {
      const clean = phone.replace(/\D/g, '');
      Linking.openURL(`https://wa.me/${clean}`).catch(() => {
        toast.info('WhatsApp', phone);
      });
    } else {
      toast.info('WhatsApp', 'No WhatsApp number available.');
    }
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '',
          headerTransparent: true,
          headerTintColor: '#FFFFFF',
        }}
      />
      <QueryBoundary query={carQuery}>
        {(car: any) => {
          const images = car.images ?? [];
          const currentImage = images[activeImageIndex] ?? images[0];
          const showroom = car.showroom;

          return (
            <View className="flex-1">
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerClassName="pb-28"
              >
                {/* Image Gallery Hero */}
                <View className="relative aspect-[16/11] w-full bg-neutral-900">
                  {currentImage ? (
                    <Image
                      source={{ uri: getPublicUrl('car-images', currentImage.storage_path) }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <Car size={48} color={mutedColor} />
                    </View>
                  )}

                  {/* Gradient Overlay */}
                  <View className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

                  {/* Image Counter Badge */}
                  {images.length > 1 && (
                    <View className="absolute bottom-3 right-4 rounded-full bg-black/60 px-3 py-1">
                      <Text className="text-xs font-bold text-white">
                        {activeImageIndex + 1} / {images.length}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Thumbnails Row */}
                {images.length > 1 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="px-4 py-2 gap-2"
                  >
                    {images.map((img: any, idx: number) => (
                      <TouchableOpacity
                        key={img.id || idx}
                        onPress={() => setActiveImageIndex(idx)}
                        className={`overflow-hidden rounded-xl border-2 ${
                          activeImageIndex === idx ? 'border-primary' : 'border-transparent'
                        }`}
                      >
                        <Image
                          source={{ uri: getPublicUrl('car-images', img.storage_path) }}
                          style={{ width: 64, height: 44 }}
                          contentFit="cover"
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}

                {/* Main Vehicle Details */}
                <View className="p-4 gap-4">
                  {/* Title & Price Header */}
                  <View className="gap-1">
                    <View className="flex-row items-center justify-between">
                      <Text variant="caption" className="text-muted-foreground uppercase font-bold tracking-wider">
                        {car.brand?.name} • {car.model?.name}
                      </Text>
                      {car.is_featured && (
                        <Badge variant="default" label="Featured" />
                      )}
                    </View>

                    <Text variant="heading" className="font-extrabold text-foreground">
                      {car.year} {car.title}
                    </Text>

                    <Text variant="title" className="font-black text-primary pt-1">
                      {formatCurrency(car.price, car.currency)}
                    </Text>
                  </View>

                  {/* Quick Specs Chips */}
                  <View className="flex-row flex-wrap gap-2 pt-1">
                    <View className="flex-row items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                      <Gauge size={15} color={primaryColor} />
                      <Text className="text-xs font-semibold text-foreground">
                        {car.mileage?.toLocaleString() ?? 0} km
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                      <Compass size={15} color={primaryColor} />
                      <Text className="text-xs font-semibold text-foreground">
                        {car.transmission || 'Automatic'}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                      <Fuel size={15} color={primaryColor} />
                      <Text className="text-xs font-semibold text-foreground">
                        {car.fuel_type || 'Petrol'}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                      <MapPin size={15} color={primaryColor} />
                      <Text className="text-xs font-semibold text-foreground">
                        {car.governorate || 'Baghdad'}
                      </Text>
                    </View>
                  </View>

                  {/* Specifications Card */}
                  <Card className="p-4 gap-3 border border-border">
                    <Text className="font-bold text-sm text-foreground">
                      Vehicle Specifications
                    </Text>

                    <View className="divide-y divide-border">
                      <View className="flex-row justify-between py-2">
                        <Text className="text-xs text-muted-foreground">Condition</Text>
                        <Text className="text-xs font-bold text-foreground">{car.condition || 'Used'}</Text>
                      </View>

                      <View className="flex-row justify-between py-2">
                        <Text className="text-xs text-muted-foreground">Body Type</Text>
                        <Text className="text-xs font-bold text-foreground">{car.body_type || 'SUV'}</Text>
                      </View>

                      <View className="flex-row justify-between py-2">
                        <Text className="text-xs text-muted-foreground">Color (Exterior)</Text>
                        <Text className="text-xs font-bold text-foreground">{car.color_exterior || 'White'}</Text>
                      </View>

                      {car.vin && (
                        <View className="flex-row justify-between py-2">
                          <Text className="text-xs text-muted-foreground">VIN / Chassis</Text>
                          <Text className="text-xs font-mono font-bold text-foreground">{car.vin}</Text>
                        </View>
                      )}
                    </View>
                  </Card>

                  {/* Description */}
                  {car.description && (
                    <Card className="p-4 gap-2 border border-border">
                      <Text className="font-bold text-sm text-foreground">
                        Dealer Description
                      </Text>
                      <Text className="text-xs text-muted-foreground leading-relaxed">
                        {car.description}
                      </Text>
                    </Card>
                  )}

                  {/* Showroom Card */}
                  {showroom && (
                    <Card className="p-4 gap-3 border border-border">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-3">
                          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 overflow-hidden">
                            {showroom.logo_url ? (
                              <Image source={{ uri: showroom.logo_url }} style={{ width: 48, height: 48 }} contentFit="cover" />
                            ) : (
                              <Store size={24} color={primaryColor} />
                            )}
                          </View>
                          <View>
                            <View className="flex-row items-center gap-1">
                              <Text className="font-bold text-sm text-foreground">{showroom.name}</Text>
                              <ShieldCheck size={14} color="#16A34A" />
                            </View>
                            <Text variant="caption" className="text-muted-foreground">
                              {showroom.city || 'Baghdad'} • Authorized Dealership
                            </Text>
                          </View>
                        </View>

                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => router.push(`/(customer)/showrooms/${showroom.id}`)}
                          label="Profile"
                        />
                      </View>
                    </Card>
                  )}
                </View>
              </ScrollView>

              {/* Bottom Sticky Action Bar */}
              <View className="absolute bottom-0 left-0 right-0 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md">
                <View className="flex-row items-center gap-3">
                  {/* Favorite Toggle Button */}
                  <TouchableOpacity
                    onPress={handleToggleFavorite}
                    className={`h-12 w-12 items-center justify-center rounded-2xl border ${
                      isFavorite
                        ? 'border-destructive bg-destructive/10'
                        : 'border-border bg-muted/40'
                    }`}
                    activeOpacity={0.7}
                  >
                    <Heart
                      size={22}
                      color={isFavorite ? destructiveColor : mutedColor}
                      fill={isFavorite ? destructiveColor : 'transparent'}
                    />
                  </TouchableOpacity>

                  {/* Call Showroom Button */}
                  {showroom?.phone && (
                    <Button
                      variant="outline"
                      className="flex-1 h-12 flex-row items-center justify-center gap-1.5"
                      onPress={() => handleCall(showroom.phone)}
                    >
                      <Phone size={18} color={primaryColor} />
                      <Text className="font-bold text-primary text-sm">
                        {t('common.call', 'Call')}
                      </Text>
                    </Button>
                  )}

                  {/* WhatsApp Showroom Button */}
                  {(showroom?.whatsapp_number || showroom?.phone) && (
                    <Button
                      variant="default"
                      className="flex-1 h-12 flex-row items-center justify-center gap-1.5 bg-emerald-600 active:bg-emerald-700"
                      onPress={() => handleWhatsApp(showroom.whatsapp_number || showroom.phone)}
                    >
                      <Phone size={18} color="#FFFFFF" />
                      <Text className="font-bold text-white text-sm">
                        WhatsApp
                      </Text>
                    </Button>
                  )}
                </View>
              </View>
            </View>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
