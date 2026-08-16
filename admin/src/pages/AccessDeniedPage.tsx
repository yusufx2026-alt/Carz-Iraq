import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { useLogout } from '@/features/auth/useLogout';

/**
 * Reached when a session authenticates successfully but its role isn't
 * SUPER_ADMIN (Prompt 05 §4/§13: "Deny Access + Logout" -- a valid
 * ADMIN/DEALER/CUSTOMER login must never render any admin screen, not even
 * briefly). The only action here is signing out; there is nothing else this
 * account is allowed to do in this app.
 */
export function AccessDeniedPage() {
  const { t } = useTranslation();
  const logout = useLogout();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-destructive" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-foreground">{t('auth.accessDeniedTitle')}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t('auth.accessDeniedDescription')}
        </p>
      </div>
      <Button variant="outline" onClick={() => logout.mutate()} loading={logout.isPending}>
        {t('auth.signOutAndReturn')}
      </Button>
    </div>
  );
}
