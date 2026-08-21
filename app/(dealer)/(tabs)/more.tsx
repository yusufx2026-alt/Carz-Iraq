import { router } from 'expo-router';
import {
  Bell,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Receipt,
  Settings,
  Shield,
  ShieldCheck,
  Store,
  Sun,
  TrendingUp,
  User,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useShowroomDetails } from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { useThemeStore } from '@/stores/themeStore';

export default function DealerMoreHubScreen() {
  const { t } = useTranslation();
  const { profile, email } = useAuth();
  const { confirmLogout } = useLogoutConfirm();
  const language = useLocaleStore((state) => state.language);
  const setLanguage = useLocaleStore((state) => state.setLanguage);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  const showroomIdsQuery = useMyShowroomIds();
  const primaryShowroomId = showroomIdsQuery.data?.[0] ?? null;
  const showroomQuery = useShowroomDetails(primaryShowroomId);
  const showroom = showroomQuery.data;

  const [aboutModalVisible, setAboutModalVisible] = useState(false);

  return (
    <Screen edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-16 px-4">
        {/* Dealer & Showroom Header Card */}
        <View className="py-2">
          <AccountHeader
            avatarUrl={showroom?.logo_url || profile?.avatar_url}
            name={showroom?.name || profile?.full_name || 'Showroom Owner'}
            subtitle={email || showroom?.phone || ''}
          />
        </View>

        <Separator className="my-2" />

        {/* Section 1: Showroom & Team */}
        <View className="gap-1 my-2">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground px-1 mb-1">
            {t('dealer.more.showroomSection')}
          </Text>

          <Pressable
            onPress={() => router.push('/(dealer)/showroom')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <Store size={18} color={primaryColor} />
              </View>
              <View className="flex-1">
                <Text className="font-semibold">{t('dealer.more.showroomProfile')}</Text>
                <Text variant="caption">{t('dealer.more.showroomProfileSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/(dealer)/branches')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10">
                <Building2 size={18} color="#3B82F6" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold">{t('dealer.more.branches')}</Text>
                <Text variant="caption">{t('dealer.more.branchesSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>
        </View>

        <Separator className="my-3" />

        {/* Section 2: Operations & Business */}
        <View className="gap-1 my-2">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground px-1 mb-1">
            {t('dealer.more.operationsSection')}
          </Text>

          <Pressable
            onPress={() => router.push('/(dealer)/subscription')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10">
                <CreditCard size={18} color="#F59E0B" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold">{t('dealer.more.subscription')}</Text>
                <Text variant="caption">{t('dealer.more.subscriptionSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/(dealer)/billing')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
                <Receipt size={18} color="#6366F1" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold">{t('dealer.more.billing')}</Text>
                <Text variant="caption">{t('dealer.more.billingSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/(dealer)/analytics')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-teal-500/10">
                <TrendingUp size={18} color="#14B8A6" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold">{t('dealer.more.analytics')}</Text>
                <Text variant="caption">{t('dealer.more.analyticsSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>
        </View>

        <Separator className="my-3" />

        {/* Section 3: System & Settings */}
        <View className="gap-1 my-2">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground px-1 mb-1">
            {t('dealer.more.systemSection')}
          </Text>

          <Pressable
            onPress={() => router.push('/(dealer)/notifications')}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <Bell size={18} color={mutedColor} />
              <Text className="font-medium">{t('dealer.more.notifications')}</Text>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>

          {/* Language Toggle */}
          <View className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2">
            <View className="flex-row items-center gap-3">
              <Globe size={18} color={mutedColor} />
              <Text className="font-medium">{t('settings.language')}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-muted p-1 rounded-lg">
              <TouchableOpacity
                onPress={() => setLanguage('en')}
                className={`px-3 py-1 rounded-md ${language === 'en' ? 'bg-card shadow-xs' : ''}`}
              >
                <Text className={`text-xs font-semibold ${language === 'en' ? 'text-primary' : 'text-muted-foreground'}`}>
                  English
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLanguage('ar')}
                className={`px-3 py-1 rounded-md ${language === 'ar' ? 'bg-card shadow-xs' : ''}`}
              >
                <Text className={`text-xs font-semibold ${language === 'ar' ? 'text-primary' : 'text-muted-foreground'}`}>
                  العربية
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Theme Toggle */}
          <View className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2">
            <View className="flex-row items-center gap-3">
              {theme === 'dark' ? <Moon size={18} color={mutedColor} /> : <Sun size={18} color={mutedColor} />}
              <Text className="font-medium">{t('settings.theme')}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-muted p-1 rounded-lg">
              <TouchableOpacity
                onPress={() => setTheme('light')}
                className={`px-2.5 py-1 rounded-md ${theme === 'light' ? 'bg-card shadow-xs' : ''}`}
              >
                <Text className={`text-xs font-semibold ${theme === 'light' ? 'text-primary' : 'text-muted-foreground'}`}>
                  {t('settings.themeLight')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTheme('dark')}
                className={`px-2.5 py-1 rounded-md ${theme === 'dark' ? 'bg-card shadow-xs' : ''}`}
              >
                <Text className={`text-xs font-semibold ${theme === 'dark' ? 'text-primary' : 'text-muted-foreground'}`}>
                  {t('settings.themeDark')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTheme('system')}
                className={`px-2.5 py-1 rounded-md ${theme === 'system' ? 'bg-card shadow-xs' : ''}`}
              >
                <Text className={`text-xs font-semibold ${theme === 'system' ? 'text-primary' : 'text-muted-foreground'}`}>
                  {t('settings.themeSystem')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Pressable
            onPress={() => setAboutModalVisible(true)}
            className="flex-row items-center justify-between py-3 px-3 rounded-xl bg-card border border-border/60 mt-2"
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <Info size={18} color={mutedColor} />
              <Text className="font-medium">{t('settings.aboutCarzIraq')}</Text>
            </View>
            <ChevronRight size={18} color={mutedColor} />
          </Pressable>
        </View>

        <Separator className="my-4" />

        {/* Logout */}
        <Pressable
          onPress={confirmLogout}
          className="flex-row items-center justify-center gap-2 py-3.5 rounded-xl bg-destructive/10 border border-destructive/20"
          accessibilityRole="button"
        >
          <LogOut size={18} color={destructiveColor} />
          <Text className="text-destructive font-bold">{t('auth.logout')}</Text>
        </Pressable>

        <Text variant="caption" className="text-center mt-4">
          {t('app.name')} Dealer Hub • v1.0.0
        </Text>
      </ScrollView>

      {/* About Modal */}
      <Modal visible={aboutModalVisible} animationType="fade" transparent>
        <Pressable onPress={() => setAboutModalVisible(false)} className="flex-1 bg-black/50 justify-center p-4">
          <Card className="p-5 gap-3">
            <Text variant="heading" className="font-bold text-primary">Carz Iraq Dealer Portal</Text>
            <Text className="text-sm text-foreground">
              Official dealership management suite for publishing vehicle listings, managing branches, receiving verified customer requests, customer direct chat, and tracking sales conversions in Iraq.
            </Text>
            <Button label={t('common.close')} onPress={() => setAboutModalVisible(false)} className="mt-2" />
          </Card>
        </Pressable>
      </Modal>
    </Screen>
  );
}
