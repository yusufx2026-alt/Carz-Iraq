import { Image } from 'expo-image';
import { Gauge } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { Car } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';

export interface CarCardProps {
  car: Car;
  coverImageUrl?: string | null;
  onPress?: () => void;
}

/** Compact listing card used in feeds/search results/favorites. The full spec sheet lives on the car detail screen, not here. */
export function CarCard({ car, coverImageUrl, onPress }: CarCardProps) {
  const language = useLocaleStore((state) => state.language);
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={car.title}>
      <Card className="overflow-hidden p-0">
        <View className="aspect-[16/10] w-full bg-muted">
          {coverImageUrl && (
            <Image source={{ uri: coverImageUrl }} style={{ flex: 1 }} contentFit="cover" />
          )}
        </View>
        <View className="gap-1.5 p-3">
          <Text className="font-semibold" numberOfLines={1}>
            {car.title}
          </Text>
          <Text variant="heading" className="text-primary">
            {formatCurrency(car.price_amount, car.price_currency, language)}
          </Text>
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1">
              <Gauge size={14} color={mutedColor} />
              <Text variant="caption">{formatNumber(car.mileage_km, language)} km</Text>
            </View>
            <Badge variant="secondary" label={String(car.year)} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
