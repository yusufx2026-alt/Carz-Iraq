import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import {
  WorkingHoursEditor,
  DEFAULT_WORKING_HOURS,
} from '@/components/showrooms/working-hours-editor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { IRAQ_GOVERNORATES, type IraqGovernorate } from '@/constants/app';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useCreateBranch } from '@/features/showrooms/useShowrooms';
import { showroomBranchSchema, type ShowroomBranchInput } from '@/schemas/showroom.schema';
import type { WorkingHours } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

export default function CreateBranchScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const createMutation = useCreateBranch();
  const [workingHours, setWorkingHours] = useState<WorkingHours>(DEFAULT_WORKING_HOURS);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ShowroomBranchInput>({
    resolver: zodResolver(showroomBranchSchema),
    defaultValues: { isPrimary: false },
  });

  const governorateOptions: SelectOption[] = IRAQ_GOVERNORATES.map((code) => ({
    label: t(`governorates.${code}`, code),
    value: code,
  }));

  const submit = handleSubmit((values) => {
    if (!activeShowroomId) return;
    createMutation.mutate(
      {
        showroomId: activeShowroomId,
        name: values.name,
        governorate: values.governorate as IraqGovernorate,
        addressLine: values.addressLine,
        phone: values.phone || null,
        isPrimary: values.isPrimary,
        workingHours,
      },
      {
        onSuccess: () => {
          toast.success(
            t('dealerShowroom.branchCreatedTitle'),
            t('dealerShowroom.branchCreatedBody'),
          );
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  });

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerShowroom.addBranch') }} />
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
          loading={createMutation.isPending}
          className="mt-2"
        />
      </ScrollView>
    </Screen>
  );
}
