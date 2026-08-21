import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Select } from '@/components/ui/select';
import { LANGUAGE_META, SUPPORTED_LANGUAGES } from '@/constants/languages';
import { useAuth } from '@/features/auth/useAuth';
import { useUpdateProfile } from '@/features/auth/useProfile';
import { useTheme } from '@/hooks/useTheme';
import { useLocaleStore } from '@/stores/localeStore';

/** Language + theme selectors shared by every role's settings screen. */
export function AppPreferences() {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  const language = useLocaleStore((state) => state.language);
  const setLanguage = useLocaleStore((state) => state.setLanguage);
  const { userId } = useAuth();
  const updateProfileMutation = useUpdateProfile(userId);

  return (
    <View className="gap-6">
      <Select
        label={t('settings.language')}
        value={language}
        onChange={(value) => {
          void setLanguage(value);
          // Best-effort: the device-local language is authoritative regardless
          // of whether this write succeeds -- see localeStore.setLanguage().
          if (userId) updateProfileMutation.mutate({ preferred_locale: value });
        }}
        sheetTitle={t('settings.language')}
        options={SUPPORTED_LANGUAGES.map((code) => ({
          value: code,
          label: LANGUAGE_META[code].nativeName,
        }))}
      />

      <Select
        label={t('settings.theme')}
        value={preference}
        onChange={(value) => setPreference(value as typeof preference)}
        sheetTitle={t('settings.theme')}
        options={[
          { value: 'light', label: t('settings.themeLight') },
          { value: 'dark', label: t('settings.themeDark') },
          { value: 'system', label: t('settings.themeSystem') },
        ]}
      />
    </View>
  );
}
