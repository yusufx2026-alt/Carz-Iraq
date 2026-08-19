import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import type { DealerVerificationStatus } from '@/constants/statuses';
import { getPublicUrl } from '@/lib/storage';
import type { Showroom } from '@/types/showroom';

export interface DealerCardProps {
  showroom: Showroom;
  verificationStatus: DealerVerificationStatus;
  city?: string;
  vehicleCount?: number;
  onViewShowroom?: () => void;
  onMessage?: () => void;
}

/** The "Dealer" section on a vehicle detail screen: who's selling it, whether they're verified, and the two actions every listing offers -- View Showroom / Message Dealer. */
export function DealerCard({
  showroom,
  verificationStatus,
  city,
  vehicleCount,
  onViewShowroom,
  onMessage,
}: DealerCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-3">
        <Avatar
          uri={showroom.logo_url ? getPublicUrl('showroom-images', showroom.logo_url) : null}
          name={showroom.name}
          size={44}
        />
        <View className="flex-1 gap-1">
          <Text variant="label" numberOfLines={1}>
            {showroom.name}
          </Text>
          <View className="flex-row items-center gap-2">
            <StatusBadge domain="dealerVerification" status={verificationStatus} />
            {city && <Text variant="caption">{city}</Text>}
          </View>
          {vehicleCount != null && (
            <Text variant="caption">{t('showroom.vehicleCount', { count: vehicleCount })}</Text>
          )}
        </View>
      </View>
      {(onViewShowroom || onMessage) && (
        <View className="flex-row gap-2">
          {onViewShowroom && (
            <Button
              variant="outline"
              label={t('showroom.viewShowroom')}
              onPress={onViewShowroom}
              className="flex-1"
            />
          )}
          {onMessage && (
            <Button
              label={t('carRequest.actions.contactDealer')}
              onPress={onMessage}
              className="flex-1"
            />
          )}
        </View>
      )}
    </Card>
  );
}
