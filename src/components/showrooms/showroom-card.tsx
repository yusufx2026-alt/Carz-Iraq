import { MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import type { Showroom } from '@/types/showroom';

export interface ShowroomCardProps {
  showroom: Showroom;
  city?: string;
  vehicleCount?: number;
  onPress?: () => void;
}

export function ShowroomCard({ showroom, city, vehicleCount, onPress }: ShowroomCardProps) {
  const { t } = useTranslation();
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={showroom.name}>
      <Card className="flex-row items-center gap-3">
        <Avatar
          uri={showroom.logo_url ? getPublicUrl('showroom-images', showroom.logo_url) : null}
          name={showroom.name}
          size={48}
        />
        <View className="flex-1 gap-0.5">
          <Text variant="label" numberOfLines={1}>
            {showroom.name}
          </Text>
          {city && (
            <View className="flex-row items-center gap-1">
              <MapPin size={12} color={mutedColor} />
              <Text variant="caption">{city}</Text>
            </View>
          )}
          {vehicleCount != null && (
            <Text variant="caption">{t('showroom.vehicleCount', { count: vehicleCount })}</Text>
          )}
        </View>
      </Card>
    </Pressable>
  );
}
