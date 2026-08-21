import { Stack } from 'expo-router';
import {
  CreditCard,
  Download,
  FileText,
  Receipt,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useShowroomInvoices } from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';

export default function DealerBillingScreen() {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const invoicesQuery = useShowroomInvoices(showroomId);
  const invoices = invoicesQuery.data ?? [];

  const handleDownloadReceipt = (invoiceId: string) => {
    toast.info('Receipt', `Downloading invoice PDF receipt #${invoiceId.slice(0, 8)}...`);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.billing.title'),
        }}
      />

      <View className="flex-1 px-4 pt-3">
        {invoicesQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : invoices.length === 0 ? (
          <EmptyState
            title={t('dealer.billing.emptyTitle')}
            description={t('dealer.billing.emptyDescription')}
          />
        ) : (
          <FlatList
            data={invoices}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-16"
            refreshControl={
              <RefreshControl
                refreshing={invoicesQuery.isRefetching}
                onRefresh={() => invoicesQuery.refetch()}
              />
            }
            renderItem={({ item }) => (
              <Card className="p-4 gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2.5">
                    <View className="h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                      <Receipt size={18} color={primaryColor} />
                    </View>
                    <View>
                      <Text className="font-bold text-base">
                        {t('dealer.billing.invoiceNumber', { number: item.id.slice(0, 8).toUpperCase() })}
                      </Text>
                      <Text variant="caption">
                        {new Date(item.created_at).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>

                  <Badge
                    variant={item.status === 'COMPLETED' ? 'default' : item.status === 'PENDING' ? 'secondary' : 'destructive'}
                    label={item.status}
                  />
                </View>

                <View className="flex-row items-center justify-between pt-1">
                  <View className="flex-row items-center gap-2">
                    <CreditCard size={15} color={mutedColor} />
                    <Text variant="caption">
                      {item.payment_method ?? 'ZainCash / FastPay / QiCard'}
                    </Text>
                  </View>
                  <Text className="font-bold text-base text-foreground">
                    {formatCurrency(item.amount, item.currency as any, language)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-end pt-2 border-t border-border mt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-row items-center gap-1.5"
                    onPress={() => handleDownloadReceipt(item.id)}
                  >
                    <Download size={14} color={primaryColor} />
                    <Text className="text-primary font-semibold text-xs">{t('dealer.billing.downloadPdf')}</Text>
                  </Button>
                </View>
              </Card>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
