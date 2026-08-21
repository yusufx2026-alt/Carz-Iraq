import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { WorkingHoursEditor } from '@/components/showrooms/working-hours-editor';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { IRAQ_GOVERNORATES, type IraqGovernorate } from '@/constants/app';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useAllShowroomBranches, useUpdateBranch } from '@/features/showrooms/useShowrooms';
import { showroomBranchSchema, type ShowroomBranchInput } from '@/schemas/showroom.schema';
import type { ShowroomBranch, WorkingHours } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

export default function EditBranchScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeShowroomId } = useActiveShowroomId();
  const branchesQuery = useAllShowroomBranches(activeShowroomId ?? '');
  const branch = branchesQuery.data?.find((row) => row.id === id);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerShowroom.editBranch') }} />
      {branchesQuery.isPending ? (
        <LoadingState />
      ) : branchesQuery.isError ? (
        <ErrorState error={branchesQuery.error} onRetry={() => void branchesQuery.refetch()} />
      ) : !branch ? (
        <EmptyState title={t('dealerShowroom.branchNotFound')} />
      ) : (
        <EditBranchForm branch={branch} showroomId={activeShowroomId as string} />
      )}
    </Screen>
  );
}

function EditBranchForm({ branch, showroomId }: { branch: ShowroomBranch; showroomId: string }) {
  const { t } = useTranslation();
  const updateMutation = useUpdateBranch(branch.id, showroomId);
  const [workingHours, setWorkingHours] = useState<WorkingHours>(
    (branch.working_hours as WorkingHours | null) ?? {},
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ShowroomBranchInput>({
    resolver: zodResolver(showroomBranchSchema),
    defaultValues: {
      name: branch.name,
      governorate: branch.governorate as IraqGovernorate,
      addressLine: branch.address_line,
      phone: branch.phone ?? '',
      isPrimary: branch.is_primary,
    },
  });

  const governorateOptions: SelectOption[] = IRAQ_GOVERNORATES.map((code) => ({
    label: t(`governorates.${code}`, code),
    value: code,
  }));

  const submit = handleSubmit((values) => {
    updateMutation.mutate(
      {
        name: values.name,
        governorate: values.governorate as IraqGovernorate,
        addressLine: values.addressLine,
        phone: values.phone || null,
        isPrimary: values.isPrimary,
        workingHours,
      },
      {
        onSuccess: () => {
          toast.success(t('dealerShowroom.savedTitle'), t('dealerShowroom.savedBody'));
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  });

  return (
    <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.branchName')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="governorate"
        render={({ field }) => (
          <Select
            label={t('dealerApplication.fields.governorate')}
            options={governorateOptions}
            value={field.value}
            onChange={field.onChange}
            error={errors.governorate?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="addressLine"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.address')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            error={errors.addressLine?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.branchPhone')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            keyboardType="phone-pad"
          />
        )}
      />
      <Controller
        control={control}
        name="isPrimary"
        render={({ field }) => (
          <View className="flex-row items-center justify-between rounded-md border border-border p-4">
            <Text>{t('dealerShowroom.primary')}</Text>
            <Switch value={field.value} onValueChange={field.onChange} />
          </View>
        )}
      />

      <Text variant="heading">{t('dealerApplication.fields.workingHours')}</Text>
      <WorkingHoursEditor value={workingHours} onChange={setWorkingHours} />

      <Button
        label={t('common.save')}
        onPress={() => void submit()}
        loading={updateMutation.isPending}
        className="mt-2"
      />
    </ScrollView>
  );
}
