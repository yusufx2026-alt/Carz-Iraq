import { LogOut, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { LanguageCode } from '@/constants/languages';
import { useAuth } from '@/features/auth/useAuth';
import { useLogout } from '@/features/auth/useLogout';

export function Header() {
  const { t, i18n } = useTranslation();
  const { profile, email } = useAuth();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = profile?.full_name || email || '';

  function toggleLanguage() {
    // useLocaleSync() (mounted once at the app root) reacts to this change
    // and applies document.dir/lang -- no need to do it here too.
    const next: LanguageCode = i18n.language === 'ar' ? 'en' : 'ar';
    void i18n.changeLanguage(next);
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
      <span className="text-sm font-medium text-muted-foreground">{t('roles.SUPER_ADMIN')}</span>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleLanguage}
          className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {i18n.language === 'ar' ? 'English' : 'العربية'}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary">
              <UserIcon className="h-3.5 w-3.5 text-secondary-foreground" aria-hidden="true" />
            </div>
            <span className="max-w-[10rem] truncate text-foreground">{displayName}</span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute end-0 z-10 mt-1 w-44 rounded-md border border-border bg-popover p-1 shadow-lg"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => logout.mutate()}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm text-foreground hover:bg-accent"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t('nav.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
