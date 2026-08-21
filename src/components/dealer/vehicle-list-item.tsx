import { Image } from 'expo-image';
import { Eye, Heart } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import type { ListingStatus } from '@/constants/statuses';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarSummary } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';

export interface VehicleListItemProps {
  car: CarSummary;
  onPress?: () => void;
}

/**
 * The Inventory tab's own row -- status-forward (StatusBadge is the first
 * thing a dealer needs to know about their own listing), unlike CarCard's
 * price-forward grid layout built for customer browsing. A dedicated
 * component rather than an optional "dealer mode" on CarCard, matching the
 * DashboardPreviewSection precedent: different information priority, not
 * just a different layout.
 */
export function VehicleListItem({ car, onPress }: VehicleListItemProps) {
  const language = useLocaleStore((state) => state.language);
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={car.title}>
      <Card className="flex-row gap-3 p-3">
        <View className="h-20 w-20 overflow-hidden rounded-md bg-muted">
          {car.coverImageUrl && (
            <Image source={{ uri: car.coverImageUrl }} style={{ flex: 1 }} contentFit="cover" />
          )}
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row items-start justify-between gap-2">
            <Text className="flex-1 font-semibold" numberOfLines={1}>
              {car.title}
            </Text>
            <StatusBadge domain="listing" status={car.status as ListingStatus} />
          </View>
          <Text variant="heading" className="text-primary">
            {formatCurrency(car.price_amount, car.price_currency, language)}
          </Text>
          <View className="flex-row items-center gap-3">
            <Text variant="caption">{car.year}</Text>
            <Text variant="caption">{formatNumber(car.mileage_km, language)} km</Text>
            <View className="flex-row items-center gap-1">
              <Eye size={12} color={mutedColor} />
              <Text variant="caption">{formatNumber(car.view_count, language)}</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Heart size={12} color={mutedColor} />
              <Text variant="caption">{formatNumber(car.favorite_count, language)}</Text>
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
