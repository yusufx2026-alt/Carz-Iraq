import { Check, ChevronDown, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { IRAQ_GOVERNORATES, type IraqGovernorate } from '@/constants/app';
import { useThemeColor } from '@/hooks/useThemeColor';

export interface LocationSelectorProps {
  value: IraqGovernorate;
  onChange: (governorate: IraqGovernorate) => void;
}

/** Manual location picker for Home's header -- drives "Nearby Showrooms"/"Recommended" (see locationStore.ts). Not a form field, so it uses its own compact trigger rather than the bordered <Select>. */
export function LocationSelector({ value, onChange }: LocationSelectorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('home.locationSheetTitle')}
        className="flex-row items-center gap-1"
      >
        <MapPin size={16} color={primaryColor} />
        <Text variant="label" numberOfLines={1}>
          {t(`governorates.${value}`, value)}
        </Text>
        <ChevronDown size={14} color={mutedColor} />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)} contentClassName="max-h-[70vh]">
        <Text variant="heading" className="mb-2">
          {t('home.locationSheetTitle')}
        </Text>
        <FlatList
          data={IRAQ_GOVERNORATES}
          keyExtractor={(code) => code}
          ItemSeparatorComponent={() => <Separator />}
          renderItem={({ item: code }) => (
            <Pressable
              onPress={() => {
                onChange(code);
                setOpen(false);
              }}
              className="flex-row items-center justify-between py-3"
              accessibilityRole="menuitem"
            >
              <Text>{t(`governorates.${code}`, code)}</Text>
              {code === value && <Check size={18} color={primaryColor} />}
            </Pressable>
          )}
        />
      </BottomSheet>
    </>
  );
}
