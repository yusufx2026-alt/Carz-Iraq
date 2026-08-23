import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Updates from 'expo-updates';
import { Alert, I18nManager } from 'react-native';

import { LANGUAGE_META, type LanguageCode } from '@/constants/languages';
import { i18n } from '@/i18n';

/** i18n.changeLanguage() has already resolved by the time this runs (see localeStore.setLanguage), so this alert shows in the newly-selected language, not the old one. */
function alertRestartRequired(): void {
  Alert.alert(i18n.t('settings.restartRequiredTitle'), i18n.t('settings.restartRequiredBody'));
}

/**
 * Applies native RTL/LTR for `language` if the current I18nManager state
 * doesn't already match, reloading the app (I18nManager changes only take
 * effect after a fresh reload). No-ops if the direction is already correct,
 * so this is safe to call unconditionally on every startup and language
 * change rather than each caller tracking whether a reload is needed.
 *
 * Inside Expo Go, `Updates.reloadAsync()` only reloads the JS bundle -- it
 * cannot recreate the native Activity, so I18nManager.isRTL never actually
 * flips. Calling forceRTL + reloadAsync there would detect the same "still
 * mismatched" state on every reload and loop forever (this is exactly what
 * caused the app to be stuck on the splash screen). Only a real standalone/
 * dev-client build can complete this reload, so Expo Go just asks for a
 * manual restart instead.
 */
export async function syncRtlDirection(language: LanguageCode): Promise<void> {
  const needsRtl = LANGUAGE_META[language].dir === 'rtl';
  if (I18nManager.isRTL === needsRtl) return;

  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    I18nManager.allowRTL(needsRtl);
    I18nManager.forceRTL(needsRtl);
    alertRestartRequired();
    return;
  }

  I18nManager.allowRTL(needsRtl);
  I18nManager.forceRTL(needsRtl);

  try {
    await Updates.reloadAsync();
  } catch {
    // No update service configured (e.g. a dev-client build not connected
    // to EAS Update). The layout direction is still queued for next launch.
    alertRestartRequired();
  }
}
