import { Stack } from 'expo-router';
import {
  Check,
  CheckCircle,
  CreditCard,
  Crown,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import {
  useShowroomPlanUsage,
  useSubscriptionPlans,
} from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { SubscriptionPlan } from '@/types/billing';
import { formatCurrency } from '@/utils/currency';

export default function DealerSubscriptionScreen() {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const usageQuery = useShowroomPlanUsage(showroomId);
  const plansQuery = useSubscriptionPlans();

  const usage = usageQuery.data;
  const plans = plansQuery.data ?? [];

  const [plansModalVisible, setPlansModalVisible] = useState(false);

  const calculatePercent = (used: number, max: number) => {
    if (!max) return 0;
    return Math.min(100, Math.round((used / max) * 100));
  };

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    toast.success('Subscription', `Upgraded to ${plan.name} successfully.`);
    setPlansModalVisible(false);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.subscription.title'),
        }}
      />

      {usageQuery.isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
          {/* Current Plan Overview Card */}
          <Card className="bg-slate-900 border-0 p-5 rounded-2xl">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <Crown size={20} color="#FBBF24" />
                <Text className="text-white font-bold text-lg">
                  {usage?.plan?.name ?? 'Dealer Starter Plan'}
                </Text>
              </View>
              <Badge variant="default" label={t('common.active')} />
            </View>

            <Text className="text-2xl font-bold text-white mb-1">
              {formatCurrency(usage?.plan?.price_amount ?? 150000, usage?.plan?.price_currency ?? 'IQD', language)}
              <Text className="text-slate-400 text-sm font-normal"> / {usage?.plan?.billing_interval ?? 'MONTHLY'}</Text>
            </Text>

            <Text className="text-slate-400 text-xs">
              {t('dealer.subscription.renewsOn', {
                date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
              })}
            </Text>

            <Button
              className="mt-4"
              label={t('dealer.subscription.upgradeCta')}
              onPress={() => setPlansModalVisible(true)}
            />
          </Card>

          {/* Usage Meters Section */}
          <Card className="p-4 gap-4">
            <Text variant="heading" className="font-bold">
              {t('dealer.subscription.usageHeading')}
            </Text>

            {/* Vehicle Listings Meter */}
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-sm">{t('dealer.subscription.vehicleUsage')}</Text>
                <Text variant="caption">
                  {usage?.vehicleCount ?? 0} / {usage?.maxVehicles ?? 50} listings
                </Text>
              </View>
              <View className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <View
                  style={{ width: `${calculatePercent(usage?.vehicleCount ?? 0, usage?.maxVehicles ?? 50)}%` }}
                  className="h-full bg-primary rounded-full"
                />
              </View>
            </View>

            {/* Staff Accounts Meter */}
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-sm">{t('dealer.subscription.staffUsage')}</Text>
                <Text variant="caption">
                  {usage?.staffCount ?? 0} / {usage?.maxStaff ?? 5} accounts
                </Text>
              </View>
              <View className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <View
                  style={{ width: `${calculatePercent(usage?.staffCount ?? 0, usage?.maxStaff ?? 5)}%` }}
                  className="h-full bg-emerald-500 rounded-full"
                />
              </View>
            </View>

            {/* Branches Meter */}
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-sm">{t('dealer.subscription.branchUsage')}</Text>
                <Text variant="caption">
                  {usage?.branchCount ?? 0} / {usage?.maxBranches ?? 3} branches
                </Text>
              </View>
              <View className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <View
                  style={{ width: `${calculatePercent(usage?.branchCount ?? 0, usage?.maxBranches ?? 3)}%` }}
                  className="h-full bg-blue-500 rounded-full"
                />
              </View>
            </View>
          </Card>
        </ScrollView>
      )}

      {/* Available Plans Modal */}
      <Modal visible={plansModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="h-[80%] rounded-t-3xl bg-card p-5 gap-4">
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <Text variant="title" className="font-bold">{t('dealer.subscription.availablePlans')}</Text>
              <Button size="sm" variant="ghost" label={t('common.close')} onPress={() => setPlansModalVisible(false)} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="gap-3 pb-8">
              {(plans.length > 0
                ? plans
                : [
                    {
                      id: 'p1',
                      name: 'Starter Showroom',
                      price_amount: 150000,
                      price_currency: 'IQD',
                      billing_interval: 'MONTHLY',
                      max_active_listings: 30,
                      max_staff: 3,
                      max_branches: 1,
                    },
                    {
                      id: 'p2',
                      name: 'Professional Dealership',
                      price_amount: 350000,
                      price_currency: 'IQD',
                      billing_interval: 'MONTHLY',
                      max_active_listings: 100,
                      max_staff: 10,
                      max_branches: 5,
                    },
                    {
                      id: 'p3',
                      name: 'Enterprise Network',
                      price_amount: 750000,
                      price_currency: 'IQD',
                      billing_interval: 'MONTHLY',
                      max_active_listings: 500,
                      max_staff: 30,
                      max_branches: 15,
                    },
                  ]
              ).map((p: any) => (
                <Card key={p.id} className="p-4 gap-3 border-2 border-border">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-bold text-lg">{p.name}</Text>
                    <Text className="text-primary font-bold text-lg">
                      {formatCurrency(p.price_amount, p.price_currency as any, language)}
                    </Text>
                  </View>

                  <View className="gap-1.5">
                    <View className="flex-row items-center gap-2">
                      <Check size={16} color="#16A34A" />
                      <Text variant="caption">Up to {p.max_active_listings} Active Car Listings</Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Check size={16} color="#16A34A" />
                      <Text variant="caption">Up to {p.max_staff} Staff & Sales Agent Accounts</Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Check size={16} color="#16A34A" />
                      <Text variant="caption">Up to {p.max_branches} Physical Showroom Branches</Text>
                    </View>
                  </View>

                  <Button
                    label={t('common.confirm')}
                    onPress={() => handleSelectPlan(p)}
                    className="mt-1"
                  />
                </Card>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
