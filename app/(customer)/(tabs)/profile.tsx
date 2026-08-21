import { router } from 'expo-router';
<<<<<<< HEAD
import {
  AlertTriangle,
  Bell,
  Bookmark,
  Calendar,
  ChevronRight,
  Clock,
  Globe,
  Heart,
  HelpCircle,
  History,
  Info,
  LogIn,
  LogOut,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
  UserPen,
  UserPlus,
} from 'lucide-react-native';
import React, { useState } from 'react';
=======
import { Bell, CalendarClock, ChevronRight, LogOut, Settings, Tag } from 'lucide-react-native';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
import { useTranslation } from 'react-i18next';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  TouchableOpacity,
  View,
} from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
<<<<<<< HEAD
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
=======
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
<<<<<<< HEAD
import { useMyFavorites } from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';
import { supabase } from '@/lib/supabase';
import { useGuestStore } from '@/stores/guestStore';
import { useLocaleStore } from '@/stores/localeStore';
import { useThemeStore } from '@/stores/themeStore';
import { formatCurrency } from '@/utils/currency';

export default function CustomerProfileScreen() {
  const { t } = useTranslation();
  const { profile, email, userId, isGuest } = useAuth();
  const { confirmLogout } = useLogoutConfirm();
  const language = useLocaleStore((state) => state.language);
  const setLanguage = useLocaleStore((state) => state.setLanguage);
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);
  const localFavoriteIds = useGuestStore((state) => state.localFavoriteIds);
  const recentlyViewedIds = useGuestStore((state) => state.recentlyViewedIds);
  const clearGuestData = useGuestStore((state) => state.clearGuestData);

  const primaryColor = useThemeColor('primary');
=======
import { useUnreadNotificationCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';

export default function CustomerProfileScreen() {
  const { t } = useTranslation();
  const { profile, email, userId } = useAuth();
  const { visible, requestLogout, cancelLogout, confirmLogout, isLoggingOut } = useLogoutConfirm();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(userId);
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  // Modals
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [favoritesModalVisible, setFavoritesModalVisible] = useState(false);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);

  // Edit Profile Form State
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Favorites (Authenticated or Guest)
  const favoritesQuery = useMyFavorites(userId);
  const favoriteCars = favoritesQuery.data ?? [];

  const handleSaveProfile = async () => {
    if (!userId) return;
    try {
      setSavingProfile(true);
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || null,
          phone: phone.trim() || null,
        })
        .eq('id', userId);

      if (error) throw error;
      toast.success(t('common.save', 'Saved'), 'Profile updated successfully.');
      setEditProfileVisible(false);
    } catch (err: any) {
      toast.error(t('errors.title'), err.message ?? 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleClearGuestDataConfirm = () => {
    Alert.alert(
      'Clear Guest Data',
      'This will remove all saved vehicles, recently viewed items, and search history from this device. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: () => {
            clearGuestData();
            toast.success('Cleared', 'Guest data removed from device.');
          },
        },
      ],
    );
  };

  return (
    <Screen edges={['top']}>
<<<<<<< HEAD
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="p-4 pb-16 gap-5"
=======
      <AccountHeader
        avatarUrl={getAvatarUrl(profile?.avatar_url)}
        name={profile?.full_name}
        subtitle={email}
        onPress={() => router.push('/(customer)/settings/edit-profile')}
      />

      <Separator className="mb-2" />

      <Pressable
        onPress={() => router.push('/(customer)/requests')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
      >
        {/* Profile / Account Header */}
        {userId && profile ? (
          <Card className="p-4 border border-border">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <User size={28} color={primaryColor} />
                </View>
                <View>
                  <Text variant="heading" className="font-bold">
                    {profile.full_name || 'Carz Iraq Customer'}
                  </Text>
                  <Text variant="caption" className="text-muted-foreground">
                    {email}
                  </Text>
                  <View className="flex-row items-center gap-1.5 mt-1">
                    <Badge variant="default" label="Verified Customer" />
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setFullName(profile.full_name ?? '');
                  setPhone(profile.phone ?? '');
                  setEditProfileVisible(true);
                }}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted"
                activeOpacity={0.7}
              >
                <UserPen size={16} color={primaryColor} />
              </TouchableOpacity>
            </View>
          </Card>
        ) : (
          /* Guest Mode Header Card */
          <Card className="overflow-hidden rounded-3xl border border-primary/20 bg-primary/5 p-5 shadow-sm">
            <View className="flex-row items-center gap-3">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <User size={28} color={primaryColor} />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <Text variant="heading" className="font-bold text-foreground">
                    Guest Visitor
                  </Text>
                  <Badge variant="secondary" label="Guest Mode" />
                </View>
                <Text variant="caption" className="text-muted-foreground mt-0.5">
                  Sign in or register to sync saved vehicles, send messages, and receive dealer offers.
                </Text>
              </View>
            </View>

            {/* Quick Sign In / Register Buttons */}
            <View className="flex-row items-center gap-3 mt-4">
              <Button
                variant="default"
                size="sm"
                className="flex-1 flex-row items-center justify-center gap-1.5"
                onPress={() => router.push('/(auth)/login')}
              >
                <LogIn size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">Sign In</Text>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="flex-1 flex-row items-center justify-center gap-1.5"
                onPress={() => router.push('/(auth)/register')}
              >
                <UserPlus size={15} color={primaryColor} />
                <Text className="text-xs font-semibold text-foreground">Create Account</Text>
              </Button>
            </View>
          </Card>
        )}

        {/* Saved & Activity Hub */}
        <View className="gap-2">
          <Text variant="label" className="text-muted-foreground uppercase text-xs px-1">
            {userId ? 'Activity & Saved' : 'Local Device Activity'}
          </Text>

          <Card className="divide-y divide-border overflow-hidden p-0 border border-border">
            {/* Saved Vehicles item */}
            <TouchableOpacity
              onPress={() => router.push('/(customer)/(tabs)/favorites')}
              className="flex-row items-center justify-between p-4"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
                  <Heart size={18} color="#EF4444" />
                </View>
                <View>
                  <Text className="font-semibold text-sm text-foreground">
                    {userId ? 'Saved Vehicles' : 'Saved on this Device'}
                  </Text>
                  <Text variant="caption" className="text-muted-foreground">
                    {favoriteCars.length} vehicles saved
                  </Text>
                </View>
              </View>
              <ChevronRight size={16} color={mutedColor} />
            </TouchableOpacity>

            {/* If Authenticated: My Requests shortcut */}
            {userId ? (
              <TouchableOpacity
                onPress={() => router.push('/(customer)/(tabs)/requests')}
                className="flex-row items-center justify-between p-4"
                activeOpacity={0.7}
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                    <FileText size={18} color="#10B981" />
                  </View>
                  <View>
                    <Text className="font-semibold text-sm text-foreground">
                      My Car Requests
                    </Text>
                    <Text variant="caption" className="text-muted-foreground">
                      Manage active quote requests
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={mutedColor} />
              </TouchableOpacity>
            ) : (
              /* If Guest: Clear Local Data Action */
              <TouchableOpacity
                onPress={handleClearGuestDataConfirm}
                className="flex-row items-center justify-between p-4"
                activeOpacity={0.7}
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                    <Trash2 size={18} color="#F59E0B" />
                  </View>
                  <View>
                    <Text className="font-semibold text-sm text-foreground">
                      Clear Guest Data
                    </Text>
                    <Text variant="caption" className="text-muted-foreground">
                      Erase locally saved vehicles & search history
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={mutedColor} />
              </TouchableOpacity>
            )}
          </Card>
        </View>

        {/* Preferences Section */}
        <View className="gap-2">
          <Text variant="label" className="text-muted-foreground uppercase text-xs px-1">
            {t('profile.preferences', 'Preferences')}
          </Text>

<<<<<<< HEAD
          <Card className="divide-y divide-border overflow-hidden p-0 border border-border">
            {/* Language Switcher */}
            <View className="p-4">
              <View className="flex-row items-center gap-2 mb-2">
                <Globe size={18} color={primaryColor} />
                <Text className="font-semibold text-sm text-foreground">
                  {t('profile.language', 'Language')}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {(['en', 'ar', 'ku'] as const).map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    onPress={() => setLanguage(lang)}
                    className={`flex-1 items-center justify-center rounded-xl py-2 border ${
                      language === lang
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-card'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        language === lang ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    >
                      {lang === 'en' ? 'English' : lang === 'ar' ? 'العربية' : 'کوردی'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Theme Switcher */}
            <View className="p-4">
              <View className="flex-row items-center gap-2 mb-2">
                <Sun size={18} color={primaryColor} />
                <Text className="font-semibold text-sm text-foreground">
                  {t('profile.theme', 'Appearance')}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {(['light', 'dark', 'system'] as const).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setPreference(mode)}
                    className={`flex-1 items-center justify-center rounded-xl py-2 border ${
                      preference === mode
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-card'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        preference === mode ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Card>
=======
      <Pressable
        onPress={() => router.push('/(customer)/appointments')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <CalendarClock size={20} color={mutedColor} />
          <Text>{t('nav.appointments')}</Text>
        </View>
        <ChevronRight size={18} color={mutedColor} />
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(customer)/notifications')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Bell size={20} color={mutedColor} />
          <Text>{t('notifications.title')}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          {unreadCount > 0 && (
            <Badge label={unreadCount > 9 ? '9+' : String(unreadCount)} variant="destructive" />
          )}
          <ChevronRight size={18} color={mutedColor} />
        </View>
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(customer)/settings')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Settings size={20} color={mutedColor} />
          <Text>{t('settings.title')}</Text>
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
        </View>

        {/* Support & Legal Section */}
        <View className="gap-2">
          <Text variant="label" className="text-muted-foreground uppercase text-xs px-1">
            Support & Legal
          </Text>

<<<<<<< HEAD
          <Card className="divide-y divide-border overflow-hidden p-0 border border-border">
            <TouchableOpacity
              onPress={() => setAboutModalVisible(true)}
              className="flex-row items-center justify-between p-4"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <Info size={18} color={mutedColor} />
                <Text className="font-medium text-sm text-foreground">About Carz Iraq</Text>
              </View>
              <ChevronRight size={16} color={mutedColor} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setTermsModalVisible(true)}
              className="flex-row items-center justify-between p-4"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <Shield size={18} color={mutedColor} />
                <Text className="font-medium text-sm text-foreground">Terms of Service</Text>
              </View>
              <ChevronRight size={16} color={mutedColor} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPrivacyModalVisible(true)}
              className="flex-row items-center justify-between p-4"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <HelpCircle size={18} color={mutedColor} />
                <Text className="font-medium text-sm text-foreground">Privacy Policy</Text>
              </View>
              <ChevronRight size={16} color={mutedColor} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Log Out (Authenticated Customers) */}
        {userId && (
          <Button
            variant="destructive"
            size="lg"
            className="flex-row items-center justify-center gap-2 mt-2"
            onPress={confirmLogout}
          >
            <LogOut size={18} color="#FFFFFF" />
            <Text className="font-bold text-white">{t('auth.logout.title', 'Sign Out')}</Text>
          </Button>
        )}

        <Text className="text-center text-xs text-muted-foreground/60 pt-2">
          Carz Iraq v1.0.0 • Baghdad • Erbil • Basra
        </Text>
      </ScrollView>

      {/* Favorites Modal */}
      <Modal
        visible={favoritesModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFavoritesModalVisible(false)}
      >
        <Screen>
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <View>
              <Text variant="title" className="font-bold">
                {userId ? 'Saved Vehicles' : 'Saved on Device'}
              </Text>
              <Text variant="caption">{favoriteCars.length} vehicles</Text>
            </View>
            <Button
              variant="outline"
              size="sm"
              label={t('common.close', 'Close')}
              onPress={() => setFavoritesModalVisible(false)}
            />
          </View>

          <View className="flex-1 p-4">
            {favoriteCars.length === 0 ? (
              <EmptyState
                title="No saved vehicles"
                description="Tap the heart icon on any vehicle card to save it for quick access."
                actionLabel="Explore Cars"
                onAction={() => {
                  setFavoritesModalVisible(false);
                  router.push('/(customer)/(tabs)/explore');
                }}
              />
            ) : (
              <FlatList
                data={favoriteCars}
                keyExtractor={(item) => item.id}
                contentContainerClassName="gap-3 pb-10"
                renderItem={({ item }) => (
                  <Card className="p-3">
                    <Pressable
                      onPress={() => {
                        setFavoritesModalVisible(false);
                        router.push(`/(customer)/cars/${item.id}`);
                      }}
                      className="flex-row items-center justify-between"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="font-bold text-foreground">
                          {item.year} {item.title}
                        </Text>
                        <Text className="text-xs text-primary font-bold mt-1">
                          {formatCurrency(item.price, item.currency)}
                        </Text>
                        <Text variant="caption" className="text-muted-foreground mt-0.5">
                          {item.governorate} • {item.mileage?.toLocaleString()} km
                        </Text>
                      </View>
                      <ChevronRight size={16} color={mutedColor} />
                    </Pressable>
                  </Card>
                )}
              />
            )}
          </View>
        </Screen>
      </Modal>

      {/* Edit Profile Modal (Authenticated) */}
      <Modal
        visible={editProfileVisible}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setEditProfileVisible(false)}
      >
        <Screen>
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <Text variant="title" className="font-bold">Edit Profile</Text>
            <Button
              variant="outline"
              size="sm"
              label={t('common.cancel', 'Cancel')}
              onPress={() => setEditProfileVisible(false)}
            />
          </View>

          <View className="p-4 gap-4">
            <Input
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g. Ali Al-Mansouri"
            />
            <Input
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              placeholder="+964 7XX XXX XXXX"
              keyboardType="phone-pad"
            />

            <Button
              variant="default"
              size="lg"
              className="mt-4"
              onPress={handleSaveProfile}
              disabled={savingProfile}
              label={savingProfile ? t('common.loading') : t('common.save')}
            />
          </View>
        </Screen>
      </Modal>

      {/* About Modal */}
      <Modal
        visible={aboutModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setAboutModalVisible(false)}
      >
        <Screen>
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <Text variant="title" className="font-bold">About Carz Iraq</Text>
            <Button
              variant="outline"
              size="sm"
              label={t('common.close', 'Close')}
              onPress={() => setAboutModalVisible(false)}
            />
          </View>
          <ScrollView className="p-4 gap-3">
            <Text className="text-sm text-foreground leading-relaxed">
              Carz Iraq is Iraq's premier verified automotive marketplace connecting car buyers with authorized dealerships and showrooms across Baghdad, Erbil, Basra, Sulaymaniyah, and all governorates.
            </Text>
            <Text className="text-xs text-muted-foreground mt-2">
              © 2026 Carz Iraq. All rights reserved.
            </Text>
          </ScrollView>
        </Screen>
      </Modal>

      {/* Terms Modal */}
      <Modal
        visible={termsModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setTermsModalVisible(false)}
      >
        <Screen>
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <Text variant="title" className="font-bold">Terms of Service</Text>
            <Button
              variant="outline"
              size="sm"
              label={t('common.close', 'Close')}
              onPress={() => setTermsModalVisible(false)}
            />
          </View>
          <ScrollView className="p-4 gap-3">
            <Text className="text-sm text-foreground leading-relaxed">
              By using the Carz Iraq platform, you agree to browse verified dealership listings in good faith. Vehicle details, warranties, and pricing are verified by registered showrooms.
            </Text>
          </ScrollView>
        </Screen>
      </Modal>

      {/* Privacy Modal */}
      <Modal
        visible={privacyModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <Screen>
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <Text variant="title" className="font-bold">Privacy Policy</Text>
            <Button
              variant="outline"
              size="sm"
              label={t('common.close', 'Close')}
              onPress={() => setPrivacyModalVisible(false)}
            />
          </View>
          <ScrollView className="p-4 gap-3">
            <Text className="text-sm text-foreground leading-relaxed">
              We respect your privacy. Guest browsing stores favorites and recent searches locally on your device. Authenticated accounts sync encrypted favorites, messages, and appointments safely via Supabase.
            </Text>
          </ScrollView>
        </Screen>
      </Modal>
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
