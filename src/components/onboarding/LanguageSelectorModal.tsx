import { Check, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { LANGUAGE_META, SUPPORTED_LANGUAGES, type LanguageCode } from '@/constants/languages';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';

interface LanguageSelectorModalProps {
  visible: boolean;
  onClose: () => void;
}

export function LanguageSelectorModal({ visible, onClose }: LanguageSelectorModalProps) {
  const { t } = useTranslation();
  const primary = useThemeColor('primary');
  const language = useLocaleStore((state) => state.language);
  const setLanguage = useLocaleStore((state) => state.setLanguage);

  const handleSelectLanguage = (lang: LanguageCode) => {
    onClose();
    void setLanguage(lang);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/75">
        <View className="rounded-t-[32px] border-t border-white/15 bg-background p-6 gap-5 shadow-2xl">
          {/* Header */}
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-extrabold text-foreground">
              {t('settings.language')}
            </Text>
            <Pressable
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
              accessibilityLabel="Close language selector"
            >
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Language Options */}
          <View className="gap-3">
            {SUPPORTED_LANGUAGES.map((langCode) => {
              const meta = LANGUAGE_META[langCode];
              const isSelected = language === langCode;

              return (
                <Pressable
                  key={langCode}
                  onPress={() => handleSelectLanguage(langCode)}
                  className={`flex-row items-center justify-between rounded-2xl border p-4.5 active:opacity-90 ${
                    isSelected
                      ? 'border-primary bg-primary/10'
                      : 'border-white/15 bg-card/80'
                  }`}
                  accessibilityLabel={`Select ${meta.englishName}`}
                >
                  <View className="gap-0.5">
                    <Text className="text-base font-bold text-foreground">
                      {meta.nativeName}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      {meta.englishName}
                    </Text>
                  </View>

                  {isSelected && (
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary">
                      <Check size={16} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
