import { useTranslation } from 'react-i18next';

import { settingI18nKey } from '@/constants/settingsRegistry';
import type { Json } from '@/types/database.types';
import type { PlatformSetting, SettingKey } from '@/types/settings';

import { SettingJsonListInput } from './SettingJsonListInput';
import { SettingLanguagesPicker } from './SettingLanguagesPicker';
import { SettingNumberInput } from './SettingNumberInput';
import { SettingSelect } from './SettingSelect';
import { SettingTextInput } from './SettingTextInput';
import { SettingToggle } from './SettingToggle';

export interface SettingFieldProps {
  setting: PlatformSetting;
  value: Json;
  onChange: (value: Json) => void;
  error?: string;
  disabled?: boolean;
}

const MULTILINE_KEYS = new Set<SettingKey>([
  'general.platform_description',
  'marketplace.maintenance_message_en',
  'marketplace.maintenance_message_ar',
]);
const RTL_KEYS = new Set<SettingKey>(['marketplace.maintenance_message_ar']);

function asStringArray(value: Json): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

/**
 * Dispatches on setting_type, the client-side counterpart of the backend's
 * own generic-by-type validate_setting_value() (Prompt 25 §12) -- adding a
 * setting never means inventing a new input widget, only picking one of
 * these five. ENUM options and JSON.supported_languages are short technical
 * tokens ("IQD", "en", "ltr") shown as-is, never translated per-value:
 * translating a currency/format code would make it a different code.
 */
export function SettingField({ setting, value, onChange, error, disabled }: SettingFieldProps) {
  const { t } = useTranslation();
  const key = setting.key as SettingKey;
  const i18nKey = settingI18nKey(key);
  // One dispatcher resolves labels for all 67 settings by a runtime-computed
  // key, which i18next's strict resource-key typing can't verify against
  // its literal union -- the `as never` below is the one deliberate escape
  // hatch. Safety net: settings.ts's SettingKey list is verified 1:1 against
  // the migration's own seed list (see that file's header comment), so
  // every key this ever builds has a real settings.fields.<key> entry.
  const label: string = t(`settings.fields.${i18nKey}.label` as never);
  const description: string = t(`settings.fields.${i18nKey}.description` as never, '');

  switch (setting.setting_type) {
    case 'BOOLEAN':
      return (
        <SettingToggle
          label={label}
          description={description}
          checked={value === true}
          onChange={onChange}
          disabled={disabled}
        />
      );

    case 'NUMBER':
      return (
        <SettingNumberInput
          label={label}
          description={description}
          error={error}
          value={typeof value === 'number' ? value : 0}
          onChange={onChange}
          disabled={disabled}
        />
      );

    case 'ENUM':
      return (
        <SettingSelect
          label={label}
          description={description}
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
          disabled={disabled}
          options={(Array.isArray(setting.allowed_values) ? setting.allowed_values : []).filter(
            (option): option is string => typeof option === 'string',
          )}
        />
      );

    case 'JSON':
      if (key === 'localization.supported_languages') {
        return (
          <SettingLanguagesPicker
            label={label}
            description={description}
            value={asStringArray(value)}
            onChange={onChange}
            disabled={disabled}
          />
        );
      }
      return (
        <SettingJsonListInput
          label={label}
          description={description}
          error={error}
          value={asStringArray(value)}
          onChange={onChange}
          disabled={disabled}
        />
      );

    case 'STRING':
    default:
      return (
        <SettingTextInput
          label={label}
          description={description}
          error={error}
          multiline={MULTILINE_KEYS.has(key)}
          dir={RTL_KEYS.has(key) ? 'rtl' : undefined}
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
          disabled={disabled}
        />
      );
  }
}
