import { Check, ChevronDown, Store } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Text } from '@/components/ui/text';
import { useShowroomsByIds } from '@/features/showrooms/useShowrooms';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useDealerContextStore } from '@/stores/dealerContextStore';

interface ShowroomSwitcherProps {
  showroomIds: string[];
  activeShowroomId: string;
}

/**
 * Only ever rendered by callers when showroomIds.length > 1 (checked at the
 * Dashboard header, its one call site) -- the overwhelmingly common
 * single-showroom dealer never sees this at all. Never fetches or lists any
 * showroom outside the caller's own showroomIds (RLS §6 would reject it
 * anyway, but the query itself never asks).
 */
export function ShowroomSwitcher({ showroomIds, activeShowroomId }: ShowroomSwitcherProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const setSelectedShowroomId = useDealerContextStore((state) => state.setSelectedShowroomId);
  const showroomsQuery = useShowroomsByIds(showroomIds);
  const primary = useThemeColor('primary');
  const foreground = useThemeColor('foreground');

  const activeShowroom = showroomsQuery.data?.find((showroom) => showroom.id === activeShowroomId);

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={t('dealerHome.switchShowroom')}
        className="flex-row items-center gap-1.5"
      >
        <Store size={16} color={foreground} />
        <Text variant="heading" numberOfLines={1} className="max-w-[160px]">
          {activeShowroom?.name ?? t('nav.showroom')}
        </Text>
        <ChevronDown size={16} color={foreground} />
      </Pressable>

      <BottomSheet visible={visible} onClose={() => setVisible(false)}>
        <View className="gap-1 pb-4">
          <Text variant="heading" className="px-4 pb-2">
            {t('dealerHome.switchShowroom')}
          </Text>
          {(showroomsQuery.data ?? []).map((showroom) => (
            <Pressable
              key={showroom.id}
              onPress={() => {
                setSelectedShowroomId(showroom.id);
                setVisible(false);
              }}
              accessibilityRole="button"
              className="flex-row items-center justify-between rounded-md px-4 py-3"
            >
              <Text>{showroom.name}</Text>
              {showroom.id === activeShowroomId && <Check size={18} color={primary} />}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  );
}
