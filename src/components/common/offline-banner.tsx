import * as Network from 'expo-network';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';

/**
 * A persistent top banner while the device has no active connection --
 * mounted once at the app root (app/_layout.tsx), alongside Toaster.
 * Distinct from QueryBoundary's per-screen error+retry: this is proactive
 * ("you're offline, results may be stale") rather than reactive to one
 * failed request. `isConnected === false` is the only state that shows it --
 * `undefined` (not yet resolved) and `true` both render nothing, so there's
 * no flash of the banner on cold start before the first reading arrives.
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const networkState = Network.useNetworkState();
  const insets = useSafeAreaInsets();

  if (networkState.isConnected !== false) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 z-50 items-center bg-destructive py-2"
      style={{ top: insets.top }}
    >
      <Text variant="caption" className="font-semibold text-destructive-foreground">
        {t('common.offline')}
      </Text>
    </View>
  );
}
