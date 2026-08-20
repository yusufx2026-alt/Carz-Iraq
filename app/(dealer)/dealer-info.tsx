import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import {
  useMyDealerApplication,
  useUpdateDealerInfo,
} from '@/features/dealer/useDealerApplication';
import { dealerRegistrationSchema, type DealerRegistrationInput } from '@/schemas/dealer.schema';
import type { Dealer } from '@/types/dealer';
import { toAppError } from '@/utils/errors';

export default function DealerInfoScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const applicationQuery = useMyDealerApplication(userId);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerInfo.title') }} />

      {applicationQuery.isPending ? (
        <LoadingState />
      ) : applicationQuery.isError ? (
        <ErrorState
          error={applicationQuery.error}
          onRetry={() => void applicationQuery.refetch()}
        />
      ) : !applicationQuery.data.dealer ? (
        <EmptyState title={t('dealerInfo.notFound')} />
      ) : (
        <DealerInfoForm dealer={applicationQuery.data.dealer} ownerId={userId} />
      )}
    </Screen>
  );
}

function DealerInfoForm({ dealer, ownerId }: { dealer: Dealer; ownerId: string | null }) {
  const { t } = useTranslation();
  const updateMutation = useUpdateDealerInfo(ownerId);
  const form = useForm<DealerRegistrationInput>({
    resolver: zodResolver(dealerRegistrationSchema),
    defaultValues: {
      businessName: dealer.business_name,
      businessRegistrationNumber: dealer.business_registration_number ?? '',
      taxNumber: dealer.tax_number ?? '',
    },
  });

  const save = form.handleSubmit((values) => {
    updateMutation.mutate(
      { dealerId: dealer.id, input: values },
      {
        onSuccess: () => {
          toast.success(t('dealerInfo.savedTitle'), t('dealerInfo.savedBody'));
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  });

  return (
    <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
      <View className="flex-row items-center justify-between">
        <Text variant="caption" className="text-muted-foreground">
          {t('dealerInfo.verificationStatus')}
        </Text>
        <StatusBadge domain="dealerVerification" status={dealer.verification_status} />
      </View>

      <Controller
        control={form.control}
        name="businessName"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.businessName')}
            value={field.value}
            onChangeText={field.onChange}
            error={form.formState.errors.businessName?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="businessRegistrationNumber"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.registrationNumber')}
            value={field.value}
            onChangeText={field.onChange}
          />
        )}
      />
      <Controller
        control={form.control}
        name="taxNumber"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.taxNumber')}
            value={field.value}
            onChangeText={field.onChange}
          />
        )}
      />

      <Button
        label={t('common.save')}
        onPress={save}
        loading={updateMutation.isPending}
        className="mt-2"
      />
    </ScrollView>
  );
}
