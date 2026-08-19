import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarRequestSummary } from '@/types/carRequest';
import { formatCurrency } from '@/utils/currency';

export interface RequestCardProps {
  request: CarRequestSummary;
  /** Wraps the card in a Pressable that navigates -- omit for a static summary embedded in the detail screen's own header. */
  onPress?: () => void;
  /** The list screen's "N responses" caption; the detail screen shows this in its own responses section instead. */
  showResponseCount?: boolean;
}

/**
 * The badge-row rendering (year range / price range / status) that used to
 * be hand-duplicated, nearly identically, between requests/index.tsx and
 * requests/[id].tsx -- one shared component now, used both as a navigating
 * list item and as the detail screen's static summary header.
 */
export function RequestCard({ request, onPress, showResponseCount }: RequestCardProps) {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);

  const body = (
    <Card>
      <CardContent>
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="heading" className="flex-1" numberOfLines={1}>
            {request.brand_name} {request.model_name}
          </Text>
          <StatusBadge domain="carRequest" status={request.status} />
        </View>
        <View className="flex-row flex-wrap items-center gap-2 pt-2">
          {(request.min_year || request.max_year) && (
            <Badge
              variant="secondary"
              label={`${request.min_year ?? ''}–${request.max_year ?? ''}`}
            />
          )}
          {(request.min_price != null || request.max_price != null) && (
            <Badge
              variant="secondary"
              label={`${request.min_price != null ? formatCurrency(request.min_price, request.currency, language) : ''}–${request.max_price != null ? formatCurrency(request.max_price, request.currency, language) : ''}`}
            />
          )}
        </View>
        {showResponseCount && (
          <Text variant="caption" className="pt-2">
            {t('carRequest.myRequests.responseCount', { count: request.response_count })}
          </Text>
        )}
      </CardContent>
    </Card>
  );

  if (!onPress) return body;

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {body}
    </Pressable>
  );
}
