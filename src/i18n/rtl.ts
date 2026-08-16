import * as Updates from 'expo-updates';
import { Alert, I18nManager } from 'react-native';

import { LANGUAGE_META, type LanguageCode } from '@/constants/languages';

/**
 * Applies native RTL/LTR for `language` if the current I18nManager state
 * doesn't already match, reloading the app (I18nManager changes only take
 * effect after a fresh reload). No-ops if the direction is already correct,
 * so this is safe to call unconditionally on every startup and language
 * change rather than each caller tracking whether a reload is needed.
 */
export async function syncRtlDirection(language: LanguageCode): Promise<void> {
  const needsRtl = LANGUAGE_META[language].dir === 'rtl';
  if (I18nManager.isRTL === needsRtl) return;

  I18nManager.allowRTL(needsRtl);
  I18nManager.forceRTL(needsRtl);

  try {
    await Updates.reloadAsync();
  } catch {
    // Expo Go / web / no update service configured: reloadAsync isn't
    // available there. The layout direction is still queued for next launch.
    Alert.alert(
      'Restart required',
      'Please close and reopen the app to finish switching languages.',
    );
  }
}
