import { router } from 'expo-router';
import { Sparkles, UserPlus, X } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { TouchableOpacity, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useGuestStore } from '@/stores/guestStore';

export function GuestBanner() {
  const { t } = useTranslation();
  const { isGuest } = useAuth();
  const isBannerDismissed = useGuestStore((state) => state.isBannerDismissed);
  const dismissBanner = useGuestStore((state) => state.dismissBanner);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  if (!isGuest || isBannerDismissed) {
    return null;
  }

  return (
    <Card className="mx-4 my-2 overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 p-3.5 shadow-xs">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles size={16} color={primaryColor} />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-foreground">
              Browse Cars Freely
            </Text>
            <Text className="text-[11px] text-muted-foreground leading-tight" numberOfLines={1}>
              Create an account to save vehicles and contact dealers.
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
            className="rounded-lg bg-primary px-2.5 py-1.5"
            activeOpacity={0.8}
          >
            <Text className="text-[11px] font-bold text-white">Sign Up</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={dismissBanner}
            className="p-1"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X size={16} color={mutedColor} />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );
}
