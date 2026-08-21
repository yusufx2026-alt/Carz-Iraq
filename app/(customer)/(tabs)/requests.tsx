import { router } from 'expo-router';
import {
  Calendar,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  LogIn,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  UserPlus,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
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
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useMyCarRequests } from '@/features/carRequests/useCarRequests';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { CarRequestListTab } from '@/services/carRequests.service';
import { formatCurrency } from '@/utils/currency';
import { formatRelativeTime } from '@/utils/time';

const TABS: CarRequestListTab[] = ['active', 'closed', 'expired'];

export default function CustomerRequestsTabScreen() {
  const { t } = useTranslation();
  const { userId, isGuest } = useAuth();
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const [tab, setTab] = useState<CarRequestListTab>('active');
  const requestsQuery = useMyCarRequests(userId, tab);
  const requests = requestsQuery.data ?? [];

  // If visitor is a Guest, show an attractive, high-converting Guest Gate screen
  if (isGuest || !userId) {
    return (
      <Screen edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="p-4 pb-12 gap-5"
        >
          {/* Header */}
          <View>
            <Text variant="title" className="font-bold">
              {t('carRequest.myRequests.title', 'Car Requests')}
            </Text>
            <Text variant="caption">
              Reverse car marketplace — let dealerships come to you
            </Text>
          </View>

          {/* Hero Explainer Card */}
          <Card className="overflow-hidden rounded-3xl border border-primary/30 bg-primary/5 p-6 shadow-sm">
            <View className="flex-row items-center gap-2 mb-2">
              <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
                <Send size={20} color={primaryColor} />
              </View>
              <View className="flex-1">
                <Text variant="heading" className="font-bold text-foreground">
                  Can't Find Your Dream Car?
                </Text>
                <Text className="text-xs text-muted-foreground">
                  Post a custom request and receive direct dealer quotes.
                </Text>
              </View>
            </View>

            {/* 3 Step Process */}
            <View className="my-4 gap-3 rounded-2xl bg-card p-4 border border-border">
              <View className="flex-row items-start gap-3">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary/20">
                  <Text className="text-xs font-bold text-primary">1</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-foreground">
                    Specify Your Budget & Specs
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    Choose make, model, year, body type, and target price range.
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-3">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary/20">
                  <Text className="text-xs font-bold text-primary">2</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-foreground">
                    Receive Dealer Offers
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    100+ verified showrooms across Baghdad, Erbil, & Basra submit matching vehicles.
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-3">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary/20">
                  <Text className="text-xs font-bold text-primary">3</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-foreground">
                    Compare & Chat Directly
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    Review photos, negotiate price in private chat, and schedule inspection.
                  </Text>
                </View>
              </View>
            </View>

            {/* Auth CTAs */}
            <View className="gap-2.5 pt-1">
              <Button
                variant="default"
                size="lg"
                className="w-full flex-row items-center justify-center gap-2"
                onPress={() => router.push('/(auth)/login')}
              >
                <LogIn size={18} color="#FFFFFF" />
                <Text className="font-bold text-white">Sign In to Post Request</Text>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="w-full flex-row items-center justify-center gap-2"
                onPress={() => router.push('/(auth)/register')}
              >
                <UserPlus size={18} color={primaryColor} />
                <Text className="font-semibold text-foreground">Create Free Account</Text>
              </Button>
            </View>
          </Card>
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen edges={['top']}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-3">
        <View>
          <Text variant="title" className="font-bold">{t('carRequest.myRequests.title', 'My Requests')}</Text>
          <Text variant="caption">Request a car directly from verified dealerships</Text>
        </View>
        <Button
          size="sm"
          onPress={() => router.push('/(customer)/requests/create')}
          className="flex-row items-center gap-1"
        >
          <Plus size={16} color="#FFFFFF" />
          <Text className="text-white font-semibold text-xs">{t('common.submit', 'New Request')}</Text>
        </Button>
      </View>

      {/* Tabs */}
      <View className="px-4 mb-3">
        <Tabs
          value={tab}
          defaultValue="active"
          onValueChange={(value) => setTab(value as CarRequestListTab)}
        >
          <TabsList>
            {TABS.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                label={t(`carRequest.tabs.${value}`, value)}
              />
            ))}
          </TabsList>
        </Tabs>
      </View>

      {/* Content List */}
      <View className="flex-1 px-4">
        {requestsQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : requestsQuery.isError ? (
          <View className="flex-1 items-center justify-center p-8">
            <Text className="text-destructive font-bold text-base">{t('errors.title')}</Text>
            <Button
              className="mt-4"
              variant="outline"
              label={t('common.retry')}
              onPress={() => requestsQuery.refetch()}
            />
          </View>
        ) : requests.length === 0 ? (
          <EmptyState
            title={t('carRequest.empty.title', 'No Requests in this tab')}
            description="Create a request to let dealerships send you quotes for your ideal car."
            actionLabel="Create Request"
            onAction={() => router.push('/(customer)/requests/create')}
          />
        ) : (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={requestsQuery.isRefetching}
                onRefresh={() => requestsQuery.refetch()}
              />
            }
            contentContainerClassName="pb-10 gap-3"
            renderItem={({ item }) => (
              <Card className="overflow-hidden p-0 border border-border">
                <Pressable
                  onPress={() => router.push(`/(customer)/requests/${item.id}`)}
                  className="p-4"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="font-bold text-base text-foreground">
                      {item.brand?.name} {item.model?.name} ({item.year_min} - {item.year_max})
                    </Text>
                    <Badge
                      variant={item.status === 'ACTIVE' ? 'default' : 'secondary'}
                      label={item.status}
                    />
                  </View>

                  <View className="flex-row items-center gap-4 mt-2">
                    <View className="flex-row items-center gap-1">
                      <Tag size={13} color={mutedColor} />
                      <Text className="text-xs text-muted-foreground">
                        {formatCurrency(item.budget_min, item.currency)} - {formatCurrency(item.budget_max, item.currency)}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <MapPin size={13} color={mutedColor} />
                      <Text className="text-xs text-muted-foreground">{item.governorate}</Text>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between border-t border-border mt-3 pt-2.5">
                    <View className="flex-row items-center gap-1">
                      <Clock size={12} color={mutedColor} />
                      <Text className="text-[11px] text-muted-foreground">
                        {formatRelativeTime(item.created_at)}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1 text-primary">
                      <MessageCircle size={14} color={primaryColor} />
                      <Text className="text-xs font-bold text-primary">
                        {item.responses_count ?? 0} Quotes Received
                      </Text>
                      <ChevronRight size={14} color={primaryColor} />
                    </View>
                  </View>
                </Pressable>
              </Card>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
