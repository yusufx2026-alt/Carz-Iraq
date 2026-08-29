import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bookmark,
  Building2,
  Car,
  CheckCircle2,
  ChevronRight,
  Eye,
  GitCompare,
  Heart,
  Inbox,
  LogIn,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { useOnboardingStore } from '@/stores/onboardingStore';

export default function OnboardingWelcomeScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ slide?: string }>();
  const primary = useThemeColor('primary');
  const isRtl = useLocaleStore((state) => state.isRtl);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const setSeenWelcome = useOnboardingStore((state) => state.setSeenWelcome);

  const { width: screenWidth } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showRoleModal, setShowRoleModal] = useState(false);

  useEffect(() => {
    if (params.slide) {
      const slideNum = parseInt(params.slide, 10);
      if (!isNaN(slideNum) && slideNum >= 0 && slideNum <= 3) {
        setTimeout(() => goToSlide(slideNum), 150);
      }
    }
  }, [params.slide]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems && viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const goToSlide = (index: number) => {
    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
    });
  };

  const completeAndNavigate = (path: string) => {
    setSeenWelcome();
    router.replace(path as any);
  };

  const handleSelectRole = (role: 'customer' | 'dealer') => {
    setShowRoleModal(false);
    completeAndNavigate(`/(auth)/register?type=${role}`);
  };

  const customerFeatures = [
    {
      icon: Search,
      title: t('onboarding.customer.features.explore'),
      desc: 'Browse thousands of verified cars across Baghdad, Erbil, Basra, and all governorates.',
    },
    {
      icon: GitCompare,
      title: t('onboarding.customer.features.compare'),
      desc: 'Compare engine specs, features, mileage, and prices side-by-side.',
    },
    {
      icon: Bookmark,
      title: t('onboarding.customer.features.favorites'),
      desc: 'Save your dream cars and receive instant alerts on price drops.',
    },
    {
      icon: MessageSquarePlus,
      title: t('onboarding.customer.features.request'),
      desc: 'Can’t find what you need? Send a custom request directly to showrooms.',
    },
  ];

  const dealerFeatures = [
    {
      icon: Car,
      title: t('onboarding.dealer.features.vehicles'),
      desc: 'Publish high-resolution vehicle listings with specs and showroom pricing.',
    },
    {
      icon: Inbox,
      title: t('onboarding.dealer.features.requests'),
      desc: 'Receive direct buyer requests matched to your showroom inventory.',
    },
    {
      icon: Users,
      title: t('onboarding.dealer.features.customers'),
      desc: 'Reach active car buyers and expand your showroom brand across Iraq.',
    },
    {
      icon: BarChart3,
      title: t('onboarding.dealer.features.performance'),
      desc: 'Track listing views, incoming calls, WhatsApp leads, and overall reach.',
    },
  ];

  return (
    <SafeAreaView edges={['bottom']} className="flex-1 bg-background relative">
      {/* Global Minimalist Header (Language + Theme + Skip) */}
      <OnboardingHeader
        onSkip={() => goToSlide(3)}
        showSkip={currentIndex < 3}
      />

      {/* Main Horizontal Paging FlatList */}
      <FlatList
        ref={flatListRef}
        data={[0, 1, 2, 3]}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.toString()}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
        className="flex-1"
        initialNumToRender={4}
        renderItem={({ item: index }) => {
          // SLIDE 0: APPLE-MINIMALIST WELCOME
          if (index === 0) {
            return (
              <View style={{ width: screenWidth }} className="flex-1 px-7 pt-4 pb-28">
                <ScrollView
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  <View className="items-center my-auto pt-6 pb-4">
                    {/* Clean Minimal App Icon Box */}
                    <View className="h-32 w-32 items-center justify-center rounded-[36px] bg-primary/10 border border-primary/20 shadow-sm mb-8">
                      <Car size={60} color={primary} strokeWidth={2} />
                    </View>

                    {/* Clean Bold Typography */}
                    <View className="items-center gap-3 text-center px-2">
                      <Text variant="title" className="text-center text-[34px] font-black tracking-tight leading-tight text-foreground">
                        {t('onboarding.welcome.title')}
                      </Text>
                      <Text variant="caption" className="text-center text-[16px] text-muted-foreground leading-relaxed px-2 font-normal">
                        {t('onboarding.welcome.subtitle')}
                      </Text>
                    </View>

                    {/* Apple-style Minimal Chips */}
                    <View className="flex-row flex-wrap justify-center gap-2 mt-8">
                      <View className="flex-row items-center gap-2 rounded-full bg-muted/60 px-4 py-2">
                        <ShieldCheck size={15} color={primary} />
                        <Text className="text-[12px] font-bold text-foreground">Verified Showrooms</Text>
                      </View>
                      <View className="flex-row items-center gap-2 rounded-full bg-muted/60 px-4 py-2">
                        <CheckCircle2 size={15} color={primary} />
                        <Text className="text-[12px] font-bold text-foreground">Iraqi Marketplace</Text>
                      </View>
                    </View>
                  </View>

                  {/* Ultra Minimal CTA Button */}
                  <View className="pt-6 pb-2">
                    <Pressable
                      onPress={() => goToSlide(1)}
                      className="w-full active:scale-[0.97] transition-transform"
                    >
                      <View className="h-16 w-full flex-row items-center justify-between rounded-full bg-foreground px-2 pl-7 shadow-sm">
                        <Text className="text-[16px] font-bold tracking-wide text-background">
                          {t('onboarding.welcome.getStarted')}
                        </Text>
                        <View className="h-12 w-12 items-center justify-center rounded-full bg-background">
                          <ArrowIcon size={20} color={primary} strokeWidth={2.5} />
                        </View>
                      </View>
                    </Pressable>
                  </View>
                </ScrollView>
              </View>
            );
          }

          // SLIDE 1: BUYER FEATURES (APPLE MINIMALIST)
          if (index === 1) {
            return (
              <View style={{ width: screenWidth }} className="flex-1 px-7 pt-4 pb-28">
                <ScrollView
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  <View className="my-auto gap-6">
                    {/* Header */}
                    <View className="gap-2">
                      <Text variant="title" className="text-[30px] font-black tracking-tight text-foreground">
                        {t('onboarding.customer.title')}
                      </Text>
                      <Text variant="caption" className="text-[15px] text-muted-foreground leading-relaxed">
                        {t('onboarding.customer.subtitle')}
                      </Text>
                    </View>


                    {/* Features List */}
                    <View className="gap-3">
                      {customerFeatures.map((item, i) => {
                        const Icon = item.icon;
                        return (
                          <View
                            key={i}
                            className="flex-row items-center gap-4 rounded-2xl bg-muted/40 p-3.5"
                          >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-background border border-border/40 shadow-xs">
                              <Icon size={18} color={primary} strokeWidth={2} />
                            </View>
                            <View className="flex-1">
                              <Text className="text-[14px] font-extrabold text-foreground">
                                {item.title}
                              </Text>
                              <Text className="text-[12px] text-muted-foreground leading-snug mt-0.5">
                                {item.desc}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  {/* Ultra Minimal CTA Button */}
                  <View className="pt-6 pb-2">
                    <Pressable
                      onPress={() => goToSlide(2)}
                      className="w-full active:scale-[0.97] transition-transform"
                    >
                      <View className="h-16 w-full flex-row items-center justify-between rounded-full bg-foreground px-2 pl-7 shadow-sm">
                        <Text className="text-[16px] font-bold tracking-wide text-background">
                          {t('onboarding.continue')}
                        </Text>
                        <View className="h-12 w-12 items-center justify-center rounded-full bg-background">
                          <ArrowIcon size={20} color={primary} strokeWidth={2.5} />
                        </View>
                      </View>
                    </Pressable>
                  </View>
                </ScrollView>
              </View>
            );
          }

          // SLIDE 2: DEALER FEATURES (APPLE MINIMALIST)
          if (index === 2) {
            return (
              <View style={{ width: screenWidth }} className="flex-1 px-7 pt-4 pb-28">
                <ScrollView
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  <View className="my-auto gap-6">
                    {/* Header */}
                    <View className="gap-2">
                      <View className="flex-row items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 self-start">
                        <Building2 size={13} color={primary} />
                        <Text className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
                          {t('onboarding.dealer.note')}
                        </Text>
                      </View>
                      <Text variant="title" className="text-[30px] font-black tracking-tight text-foreground">
                        {t('onboarding.dealer.title')}
                      </Text>
                      <Text variant="caption" className="text-[15px] text-muted-foreground leading-relaxed">
                        {t('onboarding.dealer.subtitle')}
                      </Text>
                    </View>

                    {/* Clean Showroom Stats Preview */}
                    <View className="rounded-[28px] border border-border/50 bg-card p-4 shadow-sm flex-row gap-3">
                      <View className="flex-1 rounded-2xl bg-muted/30 p-3">
                        <Text className="text-[11px] font-bold text-muted-foreground">Listings</Text>
                        <Text className="text-[20px] font-black text-foreground mt-0.5">28 Cars</Text>
                      </View>
                      <View className="flex-1 rounded-2xl bg-muted/30 p-3">
                        <Text className="text-[11px] font-bold text-muted-foreground">Leads</Text>
                        <Text className="text-[20px] font-black text-primary mt-0.5">2,410 Views</Text>
                      </View>
                    </View>

                    {/* Features List */}
                    <View className="gap-3">
                      {dealerFeatures.map((item, i) => {
                        const Icon = item.icon;
                        return (
                          <View
                            key={i}
                            className="flex-row items-center gap-4 rounded-2xl bg-muted/40 p-3.5"
                          >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-background border border-border/40 shadow-xs">
                              <Icon size={18} color={primary} strokeWidth={2} />
                            </View>
                            <View className="flex-1">
                              <Text className="text-[14px] font-extrabold text-foreground">
                                {item.title}
                              </Text>
                              <Text className="text-[12px] text-muted-foreground leading-snug mt-0.5">
                                {item.desc}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  {/* Ultra Minimal CTA Button */}
                  <View className="pt-6 pb-2">
                    <Pressable
                      onPress={() => goToSlide(3)}
                      className="w-full active:scale-[0.97] transition-transform"
                    >
                      <View className="h-16 w-full flex-row items-center justify-between rounded-full bg-foreground px-2 pl-7 shadow-sm">
                        <Text className="text-[16px] font-bold tracking-wide text-background">
                          {t('onboarding.continue')}
                        </Text>
                        <View className="h-12 w-12 items-center justify-center rounded-full bg-background">
                          <ArrowIcon size={20} color={primary} strokeWidth={2.5} />
                        </View>
                      </View>
                    </Pressable>
                  </View>
                </ScrollView>
              </View>
            );
          }

          // SLIDE 3: ROLE GATEWAY (APPLE MINIMALIST)
          if (index === 3) {
            return (
              <View style={{ width: screenWidth }} className="flex-1 px-7 pt-4 pb-28">
                <ScrollView
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  <View className="my-auto gap-6">
                    <View className="items-center gap-2 text-center">
                      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 mb-1">
                        <Car size={28} color={primary} />
                      </View>
                      <Text variant="title" className="text-center text-[30px] font-black tracking-tight text-foreground">
                        {t('onboarding.auth.title')}
                      </Text>
                      <Text variant="caption" className="text-center text-[14px] text-muted-foreground leading-relaxed px-2">
                        {t('onboarding.auth.subtitle')}
                      </Text>
                    </View>

                    {/* Apple-style Choice Cards */}
                    <View className="gap-3">
                      <Pressable
                        onPress={() => handleSelectRole('customer')}
                        className="flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-4 active:scale-[0.99] transition-transform shadow-xs"
                      >
                        <View className="flex-row items-center gap-4 flex-1">
                          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                            <Car size={22} color={primary} />
                          </View>
                          <View className="flex-1">
                            <Text className="text-[15px] font-extrabold text-foreground">
                              {t('onboarding.auth.asCustomer')}
                            </Text>
                            <Text className="text-[12px] text-muted-foreground mt-0.5">
                              Browse listings, compare & buy cars
                            </Text>
                          </View>
                        </View>
                        <ArrowIcon size={18} color={primary} />
                      </Pressable>

                      <Pressable
                        onPress={() => handleSelectRole('dealer')}
                        className="flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-4 active:scale-[0.99] transition-transform shadow-xs"
                      >
                        <View className="flex-row items-center gap-4 flex-1">
                          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                            <Building2 size={22} color={primary} />
                          </View>
                          <View className="flex-1">
                            <Text className="text-[15px] font-extrabold text-foreground">
                              {t('onboarding.auth.asDealer')}
                            </Text>
                            <Text className="text-[12px] text-muted-foreground mt-0.5">
                              Manage showroom & list vehicles
                            </Text>
                          </View>
                        </View>
                        <ArrowIcon size={18} color={primary} />
                      </Pressable>
                    </View>

                    {/* Secondary Actions */}
                    <View className="gap-2.5 pt-2">
                      <Pressable
                        onPress={() => completeAndNavigate('/(auth)/login')}
                        className="h-14 w-full flex-row items-center justify-center rounded-2xl bg-muted/50 border border-border/60 active:bg-muted"
                      >
                        <LogIn size={18} color={primary} className="mr-2 rtl:ml-2 rtl:mr-0" />
                        <Text className="text-[16px] font-extrabold text-foreground text-center">
                          {t('onboarding.auth.login')}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => completeAndNavigate('/(customer)/(tabs)')}
                        className="py-2 items-center active:opacity-75"
                      >
                        <Text className="text-[14px] font-bold text-muted-foreground underline">
                          {t('onboarding.auth.guest')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </ScrollView>
              </View>
            );
          }

          return null;
        }}
      />

      {/* Floating Apple-style Bottom Progress Dots & Nav */}
      <View className="absolute bottom-6 left-7 right-7 flex-row items-center justify-between z-20 pointer-events-none">
        {/* Step Indicator dots */}
        <View className="pointer-events-auto flex-row items-center gap-2 bg-card/90 border border-border/50 rounded-full px-4 py-2.5 shadow-sm">
          {[0, 1, 2, 3].map((idx) => {
            const isActive = currentIndex === idx;
            return (
              <Pressable
                key={idx}
                onPress={() => goToSlide(idx)}
                hitSlop={8}
              >
                <View
                  className={`h-2.5 rounded-full transition-all ${isActive ? 'w-6 bg-primary' : 'w-2.5 bg-muted-foreground/30'
                    }`}
                />
              </Pressable>
            );
          })}
        </View>

        {/* Quick Nav Button */}
        {currentIndex < 3 ? (
          <Pressable
            onPress={() => goToSlide(currentIndex + 1)}
            className="pointer-events-auto h-10 w-10 items-center justify-center rounded-full bg-card border border-border/60 active:bg-muted shadow-sm"
          >
            <ArrowIcon size={18} color={primary} />
          </Pressable>
        ) : (
          <View className="w-10" />
        )}
      </View>

      {/* Backup Role Modal */}
      <Modal
        visible={showRoleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="rounded-t-[36px] border-t border-border/30 bg-background p-6 gap-5 shadow-xl">
            <View className="flex-row items-center justify-between pb-1">
              <Text className="text-[20px] font-black text-foreground tracking-tight">
                {t('onboarding.auth.registerAs')}
              </Text>
              <Pressable
                onPress={() => setShowRoleModal(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted/80 active:bg-muted"
              >
                <X size={18} color={primary} />
              </Pressable>
            </View>

            <View className="gap-3 pb-4">
              <Pressable
                onPress={() => handleSelectRole('customer')}
                className="flex-row items-center justify-between rounded-2xl border border-border/50 bg-card p-4 active:bg-muted shadow-xs"
              >
                <View className="flex-row items-center gap-4">
                  <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                    <Car size={22} color={primary} />
                  </View>
                  <View>
                    <Text className="text-[16px] font-extrabold text-foreground">
                      {t('onboarding.auth.asCustomer')}
                    </Text>
                    <Text className="text-[12px] text-muted-foreground mt-0.5">
                      Browse, compare, and buy cars
                    </Text>
                  </View>
                </View>
                <ArrowIcon size={18} color={primary} />
              </Pressable>

              <Pressable
                onPress={() => handleSelectRole('dealer')}
                className="flex-row items-center justify-between rounded-2xl border border-border/50 bg-card p-4 active:bg-muted shadow-xs"
              >
                <View className="flex-row items-center gap-4">
                  <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                    <Building2 size={22} color={primary} />
                  </View>
                  <View>
                    <Text className="text-[16px] font-extrabold text-foreground">
                      {t('onboarding.auth.asDealer')}
                    </Text>
                    <Text className="text-[12px] text-muted-foreground mt-0.5">
                      Manage showroom & list vehicles
                    </Text>
                  </View>
                </View>
                <ArrowIcon size={18} color={primary} />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
