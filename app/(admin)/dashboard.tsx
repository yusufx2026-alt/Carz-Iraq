import { Link, Stack } from 'expo-router';
import type { Href } from 'expo-router';
import {
  Building2,
  CalendarClock,
  Car,
  ChevronRight,
  Flag,
  LogOut,
  Settings,
  Users,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { Screen } from '@/components/common/screen';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';

interface AdminLink {
  href: Href;
  label: string;
  icon: LucideIcon;
}

export default function AdminDashboardScreen() {
  const { t } = useTranslation();
  const { profile, email } = useAuth();
  const { visible, requestLogout, cancelLogout, confirmLogout, isLoggingOut } = useLogoutConfirm();
  const mutedColor = useThemeColor('mutedForeground');
  const destructive = useThemeColor('destructive');

  const links: AdminLink[] = [
    { href: '/(admin)/users', label: t('nav.users'), icon: Users },
    { href: '/(admin)/dealers', label: t('nav.dealers'), icon: Building2 },
    { href: '/(admin)/showrooms', label: t('nav.showrooms'), icon: Building2 },
    { href: '/(admin)/cars', label: t('nav.cars'), icon: Car },
    { href: '/(admin)/reports', label: t('nav.reports'), icon: Flag },
    { href: '/(admin)/appointments', label: t('nav.appointments'), icon: CalendarClock },
    { href: '/(admin)/settings', label: t('settings.title'), icon: Settings },
  ];

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: t('nav.dashboard') }} />

      <AccountHeader
        avatarUrl={getAvatarUrl(profile?.avatar_url)}
        name={profile?.full_name}
        subtitle={email}
      />
      <Separator className="mb-2" />

      <View>
        {links.map((link, index) => (
          <View key={link.href.toString()}>
            <Link href={link.href} asChild>
              <Pressable
                className="flex-row items-center justify-between py-4"
                accessibilityRole="button"
              >
                <View className="flex-row items-center gap-3">
                  <link.icon size={20} color={mutedColor} />
                  <Text>{link.label}</Text>
                </View>
                <ChevronRight size={18} color={mutedColor} />
              </Pressable>
            </Link>
            {index < links.length - 1 && <Separator />}
          </View>
        ))}
      </View>

      <Separator />

      <Pressable
        onPress={requestLogout}
        className="flex-row items-center gap-3 py-4"
        accessibilityRole="button"
      >
        <LogOut size={20} color={destructive} />
        <Text className="text-destructive">{t('auth.logout')}</Text>
      </Pressable>

      <ConfirmationDialog
        visible={visible}
        onClose={cancelLogout}
        onConfirm={confirmLogout}
        title={t('auth.logout')}
        description={t('auth.logoutConfirm')}
        confirmLabel={t('auth.logout')}
        destructive
        loading={isLoggingOut}
      />
    </Screen>
  );
}
