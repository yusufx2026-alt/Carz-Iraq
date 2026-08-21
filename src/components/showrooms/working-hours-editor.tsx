import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { WEEKDAY_KEYS, type WorkingHours } from '@/types/showroom';

const DEFAULT_HOURS = { open: '09:00', close: '18:00' };

interface WorkingHoursEditorProps {
  value: WorkingHours;
  onChange: (value: WorkingHours) => void;
}

/**
 * Shared by the dealer application wizard's Business/Branch step and the
 * Showroom Edit > Working Hours screen (Phase H) -- the same 7-row
 * open/closed + start/end time editor over showroom_branches.working_hours
 * (jsonb, {"sun": {"open": "09:00", "close": "18:00"}, "fri": null}, see
 * docs/DATABASE.md §4.2). Plain HH:MM text inputs rather than a native time
 * picker -- no such dependency exists in this app yet and a 24h text field
 * with a placeholder hint is enough for a first pass, editable again later.
 */
export function WorkingHoursEditor({ value, onChange }: WorkingHoursEditorProps) {
  const { t } = useTranslation();

  const setDay = (
    day: (typeof WEEKDAY_KEYS)[number],
    hours: { open: string; close: string } | null,
  ) => {
    onChange({ ...value, [day]: hours });
  };

  return (
    <View className="gap-3">
      {WEEKDAY_KEYS.map((day) => {
        const hours = value[day];
        const isOpen = hours != null;
        return (
          <View key={day} className="gap-2 rounded-lg border border-border p-3">
            <View className="flex-row items-center justify-between">
              <Text variant="label">{t(`common.weekdays.${day}`)}</Text>
              <Switch
                value={isOpen}
                onValueChange={(checked) => setDay(day, checked ? DEFAULT_HOURS : null)}
                accessibilityLabel={t(`common.weekdays.${day}`)}
              />
            </View>
            {isOpen && (
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Input
                    label={t('showroomForm.openTime')}
                    value={hours.open}
                    onChangeText={(text) => setDay(day, { open: text, close: hours.close })}
                    placeholder="09:00"
                  />
                </View>
                <View className="flex-1">
                  <Input
                    label={t('showroomForm.closeTime')}
                    value={hours.close}
                    onChangeText={(text) => setDay(day, { open: hours.open, close: text })}
                    placeholder="18:00"
                  />
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  sun: DEFAULT_HOURS,
  mon: DEFAULT_HOURS,
  tue: DEFAULT_HOURS,
  wed: DEFAULT_HOURS,
  thu: DEFAULT_HOURS,
  fri: null,
  sat: null,
};
