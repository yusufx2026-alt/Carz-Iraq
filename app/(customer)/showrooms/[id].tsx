import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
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
    </Screen>
  );
}
