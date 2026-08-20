import { router, Stack } from 'expo-router';
import { Building2, ChevronRight, Pencil, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import {
  useActiveShowroomId,
  useCanManageShowroom,
} from '@/features/dealerContext/useDealerContext';
import { useShowroomsByIds } from '@/features/showrooms/useShowrooms';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';

export default function DealerShowroomScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const showroomsQuery = useShowroomsByIds(activeShowroomId ? [activeShowroomId] : []);
  const canManageQuery = useCanManageShowroom(activeShowroomId);
  const mutedColor = useThemeColor('mutedForeground');
  const showroom = showroomsQuery.data?.[0];

  return (
    <Screen edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('nav.showroom') }} />

      {!showroom ? (
        <LoadingState />
      ) : (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Card>
            <CardContent className="items-center gap-2">
              <Avatar
                uri={showroom.logo_url ? getPublicUrl('showroom-images', showroom.logo_url) : null}
                name={showroom.name}
                size={72}
              />
              <Text variant="title">{showroom.name}</Text>
              <StatusBadge domain="showroom" status={showroom.status} />
              {showroom.description && (
                <Text variant="caption" className="text-center">
                  {showroom.description}
                </Text>
              )}
            </CardContent>
          </Card>

          {canManageQuery.data && (
            <Pressable
              onPress={() => router.push('/(dealer)/showroom/edit')}
              accessibilityRole="button"
            >
              <Card className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <Pencil size={20} color={mutedColor} />
                  <Text variant="label">{t('dealerShowroom.editProfile')}</Text>
                </View>
                <ChevronRight size={18} color={mutedColor} />
              </Card>
            </Pressable>
          )}

          <Pressable
            onPress={() => router.push('/(dealer)/showroom/branches')}
            accessibilityRole="button"
          >
            <Card className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <Building2 size={20} color={mutedColor} />
                <Text variant="label">{t('showroom.branches')}</Text>
              </View>
              <ChevronRight size={18} color={mutedColor} />
            </Card>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(dealer)/showroom/staff')}
            accessibilityRole="button"
          >
            <Card className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <Users size={20} color={mutedColor} />
                <Text variant="label">{t('dealerShowroom.staff')}</Text>
              </View>
              <ChevronRight size={18} color={mutedColor} />
            </Card>
          </Pressable>
        </ScrollView>
      )}
    </Screen>
  );
}
