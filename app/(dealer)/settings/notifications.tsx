import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import {
  useNotificationPreferencesStore,
  type ToggleableNotificationCategory,
} from '@/stores/notificationPreferencesStore';

const CATEGORIES: ToggleableNotificationCategory[] = [
  'messages',
  'appointments',
  'carRequests',
  'system',
];

export default function DealerNotificationPreferencesScreen() {
  const { t } = useTranslation();
  const disabledCategories = useNotificationPreferencesStore((state) => state.disabledCategories);
  const toggleCategory = useNotificationPreferencesStore((state) => state.toggleCategory);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('notificationPreferences.title') }} />
      <ScrollView contentContainerClassName="gap-4 pb-10 pt-2">
        <Text variant="caption">{t('notificationPreferences.subtitle')}</Text>

        <View>
          {CATEGORIES.map((category, index) => (
            <View key={category}>
              {index > 0 && <Separator />}
              <View className="flex-row items-center justify-between py-4">
                <Text>{t(`notifications.tabs.${category}`)}</Text>
                <Switch
                  value={!disabledCategories.includes(category)}
                  onValueChange={() => toggleCategory(category)}
                  accessibilityLabel={t(`notifications.tabs.${category}`)}
                />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
