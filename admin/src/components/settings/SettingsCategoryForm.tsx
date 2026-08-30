import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { SETTINGS_FIELD_ORDER } from '@/constants/settingsRegistry';
import { useResetSettings } from '@/features/settings/useResetSettings';
import { useUpdateSettings } from '@/features/settings/useUpdateSettings';
import { toast } from '@/stores/toastStore';
import type { Json } from '@/types/database.types';
import type { SettingCategoryEnum } from '@/types/database.types';
import type { PlatformSetting, SettingKey, SettingUpdateInput } from '@/types/settings';
import { AppError } from '@/utils/errors';

import { SettingField } from './SettingField';
import { UnsavedChangesBar } from './UnsavedChangesBar';

export interface SettingsCategoryFormProps {
  category: SettingCategoryEnum;
  allSettings: PlatformSetting[];
  /** Lifted to SettingsPage so it can confirm before switching category tabs while this form is dirty (Prompt 25 §33). */
  onDirtyChange?: (dirty: boolean) => void;
}

function jsonEqual(a: Json | undefined, b: Json | undefined): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface ValidationMessages {
  positive: string;
  atLeastOne: string;
  minMaxPrice: string;
  minMaxYear: string;
}

/**
 * Client-side mirror of validate_setting_value()'s per-key rules and
 * update_platform_settings()'s cross-field checks (Prompt 25 §32) -- purely
 * for instant feedback. The database re-checks every one of these
 * unconditionally on save regardless of what this function decides. Takes
 * pre-resolved message strings rather than the `t` function itself: naming
 * i18next's own TFunction type here blows up the compiler (excessively deep
 * type instantiation) once the resource file has this many keys.
 */
function validateDraft(
  messages: ValidationMessages,
  rows: PlatformSetting[],
  draft: Record<string, Json>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const row of rows) {
    const value = draft[row.key];
    if (typeof value !== 'number') continue;
    if (row.key === 'vehicles.max_images' && value <= 0) {
      errors[row.key] = messages.positive;
    }
    if (row.key === 'car_requests.expiration_days' && value <= 0) {
      errors[row.key] = messages.positive;
    }
    if (row.key === 'car_requests.max_active_per_customer' && value < 1) {
      errors[row.key] = messages.atLeastOne;
    }
    if (row.key === 'car_requests.usd_to_iqd_rate' && value <= 0) {
      errors[row.key] = messages.positive;
    }
  }

  const minPrice = draft['vehicles.min_price'];
  const maxPrice = draft['vehicles.max_price'];
  if (typeof minPrice === 'number' && typeof maxPrice === 'number' && minPrice > maxPrice) {
    errors['vehicles.min_price'] = messages.minMaxPrice;
    errors['vehicles.max_price'] = messages.minMaxPrice;
  }

  const minYear = draft['vehicles.min_year'];
  const maxYear = draft['vehicles.max_year'];
  if (typeof minYear === 'number' && typeof maxYear === 'number' && minYear > maxYear) {
    errors['vehicles.min_year'] = messages.minMaxYear;
    errors['vehicles.max_year'] = messages.minMaxYear;
  }

  return errors;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof AppError) return error.message;
  return fallback;
}

/**
 * One instance per category, remounted (via a `key={category}` from
 * SettingsPage) rather than internally resetting on category change -- a
 * fresh mount gives a clean draft/dirty/error state for free. Within one
 * mount, Realtime-driven changes to `allSettings` only refresh fields the
 * admin hasn't touched (see the sync effect below): an in-progress edit is
 * never silently overwritten, and a stale expected_version on save
 * surfaces as AppError('CONFLICT_ERROR', ...) instead (Prompt 25 §36/§45).
 */
export function SettingsCategoryForm({
  category,
  allSettings,
  onDirtyChange,
}: SettingsCategoryFormProps) {
  const { t } = useTranslation();
  const fieldKeys = SETTINGS_FIELD_ORDER[category];

  const rows = useMemo(() => {
    const byKey = new Map(allSettings.map((row) => [row.key, row]));
    return fieldKeys
      .map((key) => byKey.get(key))
      .filter((row): row is PlatformSetting => row != null);
  }, [allSettings, fieldKeys]);

  const [draft, setDraft] = useState<Record<string, Json>>(() =>
    Object.fromEntries(rows.map((row) => [row.key, row.value])),
  );
  const [dirtyKeys, setDirtyKeys] = useState<ReadonlySet<string>>(new Set());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmMaintenanceOpen, setConfirmMaintenanceOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const updateSettings = useUpdateSettings();
  const resetSettings = useResetSettings();
  const isBusy = updateSettings.isPending || resetSettings.isPending;

  const genericErrorMessage = t('settings.errors.generic');
  const validationMessages: ValidationMessages = {
    positive: t('settings.validation.positive'),
    atLeastOne: t('settings.validation.atLeastOne'),
    minMaxPrice: t('settings.validation.minMaxPrice'),
    minMaxYear: t('settings.validation.minMaxYear'),
  };

  // Soft resync: pick up Realtime/refetch changes for fields the admin
  // hasn't started editing. Fields in dirtyKeys are left alone.
  useEffect(() => {
    setDraft((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const row of rows) {
        if (!dirtyKeys.has(row.key) && !jsonEqual(next[row.key], row.value)) {
          next[row.key] = row.value;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // dirtyKeys deliberately excluded: this effect reacts to incoming data, not to the admin's own edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  useEffect(() => {
    onDirtyChange?.(dirtyKeys.size > 0);
  }, [dirtyKeys, onDirtyChange]);

  useEffect(() => {
    if (dirtyKeys.size === 0) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirtyKeys]);

  function handleFieldChange(row: PlatformSetting, value: Json) {
    setDraft((prev) => ({ ...prev, [row.key]: value }));
    setDirtyKeys((prev) => {
      const next = new Set(prev);
      if (jsonEqual(value, row.value)) next.delete(row.key);
      else next.add(row.key);
      return next;
    });
    setFieldErrors((prev) => {
      if (!(row.key in prev)) return prev;
      const next = { ...prev };
      delete next[row.key];
      return next;
    });
  }

  function runSave() {
    const updates: SettingUpdateInput[] = rows
      .filter((row) => dirtyKeys.has(row.key))
      .map((row) => ({
        key: row.key as SettingKey,
        value: draft[row.key]!,
        expected_version: row.version,
      }));
    if (updates.length === 0) return;

    updateSettings.mutate(updates, {
      onSuccess: () => {
        toast.success(t('settings.savedSuccessfully'));
        setDirtyKeys(new Set());
      },
      onError: (error) => toast.error(errorMessage(error, genericErrorMessage)),
    });
  }

  function handleSaveClick() {
    const errors = validateDraft(validationMessages, rows, draft);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    const enablingMaintenance =
      dirtyKeys.has('marketplace.maintenance_mode') &&
      draft['marketplace.maintenance_mode'] === true;
    if (enablingMaintenance) {
      setConfirmMaintenanceOpen(true);
      return;
    }
    runSave();
  }

  function handleDiscard() {
    setDraft(Object.fromEntries(rows.map((row) => [row.key, row.value])));
    setDirtyKeys(new Set());
    setFieldErrors({});
  }

  function handleResetConfirmed() {
    setConfirmResetOpen(false);
    resetSettings.mutate(fieldKeys, {
      onSuccess: () => {
        toast.success(t('settings.resetSuccessfully'));
        setDirtyKeys(new Set());
        setFieldErrors({});
      },
      onError: (error) => toast.error(errorMessage(error, genericErrorMessage)),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="divide-y divide-border pt-5">
          {rows.map((row) => (
            <SettingField
              key={row.key}
              setting={row}
              value={draft[row.key] ?? row.value}
              onChange={(value) => handleFieldChange(row, value)}
              error={fieldErrors[row.key]}
              disabled={isBusy}
            />
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => setConfirmResetOpen(true)}
        >
          {t('settings.resetToDefault')}
        </Button>
      </div>

      <UnsavedChangesBar
        visible={dirtyKeys.size > 0}
        saving={updateSettings.isPending}
        onSave={handleSaveClick}
        onDiscard={handleDiscard}
      />

      <ConfirmDialog
        open={confirmMaintenanceOpen}
        onClose={() => setConfirmMaintenanceOpen(false)}
        onConfirm={() => {
          setConfirmMaintenanceOpen(false);
          runSave();
        }}
        title={t('settings.confirmMaintenanceMode.title')}
        description={t('settings.confirmMaintenanceMode.description')}
        variant="destructive"
        confirmLabel={t('settings.saveChanges')}
        cancelLabel={t('common.cancel')}
        loading={updateSettings.isPending}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetConfirmed}
        title={t('settings.confirmReset.title')}
        description={t('settings.confirmReset.description')}
        variant="destructive"
        confirmLabel={t('settings.resetToDefault')}
        cancelLabel={t('common.cancel')}
        loading={resetSettings.isPending}
      />
    </div>
  );
}
