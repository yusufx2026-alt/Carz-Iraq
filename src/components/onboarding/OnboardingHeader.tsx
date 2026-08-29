import { Globe, Moon, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { LanguageSelectorModal } from '@/components/onboarding/LanguageSelectorModal';
import { Text } from '@/components/ui/text';
import { LANGUAGE_META } from '@/constants/languages';
import { useTheme } from '@/hooks/useTheme';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';

interface OnboardingHeaderProps {
  onSkip?: () => void;
  showSkip?: boolean;
}

export function OnboardingHeader({ onSkip, showSkip = true }: OnboardingHeaderProps) {
  const { t } = useTranslation();
  const primary = useThemeColor('primary');
  const { resolvedScheme, setPreference } = useTheme();
  const language = useLocaleStore((state) => state.language);
  const [showLangModal, setShowLangModal] = useState(false);

  const toggleTheme = () => {
    setPreference(resolvedScheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <>
      <View className="flex-row items-center justify-between pt-2 px-6 z-20">
        {/* Compact Settings Area: [ Language ] [ Theme ] */}
        <View className="flex-row items-center gap-2.5">
          {/* Language Button */}
          <Pressable
            onPress={() => setShowLangModal(true)}
            className="flex-row items-center gap-1.5 h-11 rounded-full bg-card/80 px-4 border border-white/15 active:bg-white/20 shadow-sm"
            accessibilityLabel="Choose language"
          >
            <Globe size={16} color={primary} />
            <Text className="text-xs font-bold text-foreground">
              {LANGUAGE_META[language]?.nativeName ?? 'English'}
            </Text>
          </Pressable>

          {/* Theme Button */}
          <Pressable
            onPress={toggleTheme}
            className="h-11 w-11 items-center justify-center rounded-full bg-card/80 border border-white/15 active:bg-white/20 shadow-sm"
            accessibilityLabel="Toggle theme"
          >
            {resolvedScheme === 'dark' ? (
              <Sun size={18} color="#FBBF24" />
            ) : (
              <Moon size={18} color="#6366F1" />
            )}
          </Pressable>
        </View>

        {/* Skip Button */}
        {showSkip && onSkip && (
          <Pressable
            onPress={onSkip}
            className="rounded-full px-4 py-2.5 active:bg-white/10"
          >
            <Text className="text-sm font-semibold text-muted-foreground">
              {t('onboarding.skip')}
            </Text>
          </Pressable>
        )}
      </View>

      <LanguageSelectorModal
        visible={showLangModal}
        onClose={() => setShowLangModal(false)}
      />
    </>
  );
}
