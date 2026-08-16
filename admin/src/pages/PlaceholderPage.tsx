import { Construction } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function PlaceholderPage({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border py-24 text-center">
        <Construction className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-foreground">{t('common.comingSoon')}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {t('common.comingSoonDescription')}
          </p>
        </div>
      </div>
    </div>
  );
}
