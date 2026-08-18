import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { SettingsCategoryForm } from '@/components/settings/SettingsCategoryForm';
import { ConfirmDialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import {
  categoryToSlug,
  SETTINGS_CATEGORY_ICONS,
  SETTINGS_CATEGORY_ORDER,
  slugToCategory,
} from '@/constants/settingsRegistry';
import { usePlatformSettings } from '@/features/settings/usePlatformSettings';
import { useSettingsRealtime } from '@/features/settings/useSettingsRealtime';
import type { SettingCategoryEnum } from '@/types/database.types';
import { cn } from '@/utils/cn';

const DEFAULT_CATEGORY: SettingCategoryEnum = 'GENERAL';

/**
 * Nested category routes (/settings/:category, Prompt 25 §2) rather than
 * local tab state -- each category is a real, bookmarkable, back-button-
 * friendly URL. Realtime (§36) and the one shared usePlatformSettings()
 * query (§37) are both mounted here once, above the per-category form, so
 * switching categories is a cache hit, not a refetch.
 */
export function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { category: categorySlug } = useParams<{ category: string }>();
  const category: SettingCategoryEnum =
    (categorySlug ? slugToCategory(categorySlug) : null) ?? DEFAULT_CATEGORY;

  const { data, isLoading, isError, error, refetch } = usePlatformSettings();
  useSettingsRealtime();

  const [isDirty, setIsDirty] = useState(false);
  const [pendingCategory, setPendingCategory] = useState<SettingCategoryEnum | null>(null);

  useEffect(() => {
    // A stale bookmark or typo'd slug redirects to General instead of crashing (Prompt 25 §47).
    if (categorySlug && !slugToCategory(categorySlug)) {
      navigate(`/settings/${categoryToSlug(DEFAULT_CATEGORY)}`, { replace: true });
    }
  }, [categorySlug, navigate]);

  function goToCategory(next: SettingCategoryEnum) {
    if (next === category) return;
    if (isDirty) {
      setPendingCategory(next);
      return;
    }
    navigate(`/settings/${categoryToSlug(next)}`);
  }

  function confirmDiscardAndSwitch() {
    const next = pendingCategory;
    setPendingCategory(null);
    if (next) navigate(`/settings/${categoryToSlug(next)}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{t('settings.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('settings.subtitle')}</p>
        </div>
        <Link
          to="/audit?action=setting.updated"
          className="text-sm font-medium text-primary hover:underline"
        >
          {t('settings.changeHistory')}
        </Link>
      </div>

      <div className="flex flex-col gap-6 md:flex-row">
        <nav
          aria-label={t('settings.title')}
          className="flex shrink-0 flex-row gap-1 overflow-x-auto md:w-56 md:flex-col md:overflow-visible"
        >
          {SETTINGS_CATEGORY_ORDER.map((cat) => {
            const Icon = SETTINGS_CATEGORY_ICONS[cat];
            const isActive = cat === category;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => goToCategory(cat)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-start text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                  isActive && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t(`settings.categories.${cat}`)}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1">
          {isLoading ? (
            <LoadingState message={t('settings.loading')} />
          ) : isError ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <SettingsCategoryForm
              key={category}
              category={category}
              allSettings={data ?? []}
              onDirtyChange={setIsDirty}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={pendingCategory != null}
        onClose={() => setPendingCategory(null)}
        onConfirm={confirmDiscardAndSwitch}
        title={t('settings.unsavedChangesDialog.title')}
        description={t('settings.unsavedChangesDialog.description')}
        confirmLabel={t('settings.unsavedChangesDialog.discard')}
        cancelLabel={t('settings.unsavedChangesDialog.keepEditing')}
        variant="destructive"
      />
    </div>
  );
}
