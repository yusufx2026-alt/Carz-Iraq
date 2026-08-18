import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

export interface UnsavedChangesBarProps {
  visible: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/**
 * Grouped, per-category save (Prompt 25 §34): appears once for the whole
 * category, not per field -- there is exactly one Save Changes action for
 * however many fields in this category are dirty. Fixed to the bottom of
 * the settings panel so it stays visible while scrolling a long category.
 */
export function UnsavedChangesBar({ visible, saving, onSave, onDiscard }: UnsavedChangesBarProps) {
  const { t } = useTranslation();

  if (!visible) return null;

  return (
    <div
      role="status"
      className="sticky bottom-0 flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 shadow-lg"
    >
      <p className="text-sm font-medium text-foreground">{t('settings.unsavedChangesBanner')}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onDiscard} disabled={saving}>
          {t('settings.discardChanges')}
        </Button>
        <Button onClick={onSave} loading={saving}>
          {t('settings.saveChanges')}
        </Button>
      </div>
    </div>
  );
}
