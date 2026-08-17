import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { IRAQ_GOVERNORATES } from '@/constants/app';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import { BODY_TYPES, CONDITION_TYPES, FUEL_TYPES, TRANSMISSION_TYPES } from '@/constants/statuses';
import { useAuth } from '@/features/auth/useAuth';
import {
  useCreateCarRequest,
  useSimilarActiveCarRequest,
} from '@/features/carRequests/useCarRequests';
import { useBrands, useModels } from '@/features/catalog/useCatalog';
import { carRequestSchema, type CarRequestInput } from '@/schemas/carRequest.schema';
import { toAppError } from '@/utils/errors';

type Step = 'form' | 'preview';

export default function CreateCarRequestScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const [step, setStep] = useState<Step>('form');
  const [createAnyway, setCreateAnyway] = useState(false);
  const createMutation = useCreateCarRequest();

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<CarRequestInput>({
    resolver: zodResolver(carRequestSchema),
    defaultValues: { currency: 'IQD' },
  });

  const brandId = useWatch({ control, name: 'brandId' });
  const modelId = useWatch({ control, name: 'modelId' });
  const brandsQuery = useBrands();
  const modelsQuery = useModels(brandId);
  const similarQuery = useSimilarActiveCarRequest(userId, brandId, modelId);

  const brandOptions: SelectOption[] = (brandsQuery.data ?? []).map((brand) => ({
    label: brand.name,
    value: brand.id,
  }));
  const modelOptions: SelectOption[] = (modelsQuery.data ?? []).map((model) => ({
    label: model.name,
    value: model.id,
  }));
  const governorateOptions: SelectOption[] = IRAQ_GOVERNORATES.map((code) => ({
    label: t(`governorates.${code}`, code),
    value: code,
  }));
  // Vehicle-spec enums (condition/body/fuel/transmission) are shown as their
  // raw values, matching the existing (also-unlocalized) car detail screen --
  // see app/(customer)/cars/[id].tsx's own badge rendering.
  const conditionOptions: SelectOption[] = CONDITION_TYPES.map((code) => ({
    label: code,
    value: code,
  }));
  const bodyTypeOptions: SelectOption[] = BODY_TYPES.map((code) => ({ label: code, value: code }));
  const fuelTypeOptions: SelectOption[] = FUEL_TYPES.map((code) => ({ label: code, value: code }));
  const transmissionOptions: SelectOption[] = TRANSMISSION_TYPES.map((code) => ({
    label: code,
    value: code,
  }));
  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((code) => ({
    label: code,
    value: code,
  }));

  const brandName = brandOptions.find((option) => option.value === brandId)?.label ?? '';
  const modelName = modelOptions.find((option) => option.value === modelId)?.label ?? '';

  const goToPreview = handleSubmit(() => {
    setCreateAnyway(false);
    setStep('preview');
  });

  const submit = () => {
    if (!userId) return;
    const values = getValues();
    createMutation.mutate(
      {
        customer_id: userId,
        brand_id: values.brandId,
        model_id: values.modelId,
        min_year: values.minYear ?? null,
        max_year: values.maxYear ?? null,
        min_price: values.minPrice ?? null,
        max_price: values.maxPrice ?? null,
        currency: values.currency,
        condition: values.condition ?? null,
        body_type: values.bodyType ?? null,
        fuel_type: values.fuelType ?? null,
        transmission: values.transmission ?? null,
        exterior_color: values.exteriorColor || null,
        min_mileage: values.minMileage ?? null,
        max_mileage: values.maxMileage ?? null,
        governorate: values.governorate ?? null,
        description: values.description || null,
      },
      {
        onSuccess: (created) => {
          toast.success(
            t('carRequest.create.submittedTitle'),
            t('carRequest.create.submittedBody'),
          );
          router.replace(`/(customer)/requests/${created.id}`);
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const numericField = (
    value: number | undefined,
    onChange: (value: number | undefined) => void,
  ) => ({
    value: value != null ? String(value) : '',
    onChangeText: (text: string) => onChange(text.trim() === '' ? undefined : Number(text)),
  });

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('carRequest.create.title') }} />

      {step === 'form' && (
        <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="caption">{t('carRequest.create.subtitle')}</Text>

          <Controller
            control={control}
            name="brandId"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.brand')}
                placeholder={t('carRequest.fields.brandPlaceholder')}
                options={brandOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.brandId?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="modelId"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.model')}
                placeholder={t('carRequest.fields.modelPlaceholder')}
                options={modelOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.modelId?.message}
              />
            )}
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="minYear"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.minYear')}
                    keyboardType="numeric"
                    error={errors.minYear?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="maxYear"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.maxYear')}
                    keyboardType="numeric"
                    error={errors.maxYear?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="minPrice"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.minPrice')}
                    keyboardType="numeric"
                    error={errors.minPrice?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="maxPrice"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.maxPrice')}
                    keyboardType="numeric"
                    error={errors.maxPrice?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
            <View className="w-28">
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <Select
                    label={t('carRequest.fields.currency')}
                    options={currencyOptions}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="condition"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.condition')}
                placeholder={t('common.any')}
                options={conditionOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="bodyType"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.bodyType')}
                placeholder={t('common.any')}
                options={bodyTypeOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="fuelType"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.fuelType')}
                placeholder={t('common.any')}
                options={fuelTypeOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="transmission"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.transmission')}
                placeholder={t('common.any')}
                options={transmissionOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="exteriorColor"
            render={({ field }) => (
              <Input
                label={t('carRequest.fields.color')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
              />
            )}
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="minMileage"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.minMileage')}
                    keyboardType="numeric"
                    error={errors.minMileage?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="maxMileage"
                render={({ field }) => (
                  <Input
                    label={t('carRequest.fields.maxMileage')}
                    keyboardType="numeric"
                    error={errors.maxMileage?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="governorate"
            render={({ field }) => (
              <Select
                label={t('carRequest.fields.city')}
                placeholder={t('common.any')}
                options={governorateOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <TextArea
                label={t('carRequest.fields.description')}
                placeholder={t('carRequest.fields.descriptionPlaceholder')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                error={errors.description?.message}
                maxLength={1000}
              />
            )}
          />

          <Button label={t('carRequest.create.preview')} onPress={goToPreview} className="mt-2" />
        </ScrollView>
      )}

      {step === 'preview' && (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Text variant="title">{t('carRequest.create.reviewTitle')}</Text>

          <Card>
            <CardContent>
              <Text variant="heading">
                {brandName} {modelName}
              </Text>
              <View className="flex-row flex-wrap gap-2 pt-2">
                {(getValues('minYear') || getValues('maxYear')) && (
                  <Badge
                    variant="secondary"
                    label={`${getValues('minYear') ?? ''}${getValues('minYear') || getValues('maxYear') ? '–' : ''}${getValues('maxYear') ?? ''}`}
                  />
                )}
                {(getValues('minPrice') || getValues('maxPrice')) && (
                  <Badge
                    variant="secondary"
                    label={`${getValues('minPrice') ?? ''}–${getValues('maxPrice') ?? ''} ${getValues('currency')}`}
                  />
                )}
                {getValues('condition') && (
                  <Badge variant="secondary" label={getValues('condition') as string} />
                )}
                {getValues('transmission') && (
                  <Badge variant="secondary" label={getValues('transmission') as string} />
                )}
                {getValues('governorate') && (
                  <Badge
                    variant="secondary"
                    label={t(
                      `governorates.${getValues('governorate') ?? ''}`,
                      getValues('governorate') ?? '',
                    )}
                  />
                )}
              </View>
              {getValues('description') ? (
                <>
                  <Separator className="my-3" />
                  <Text variant="caption">{getValues('description')}</Text>
                </>
              ) : null}
            </CardContent>
          </Card>

          {similarQuery.data && !createAnyway && (
            <Card className="border-warning">
              <CardContent>
                <Text>{t('carRequest.create.duplicateWarning')}</Text>
                <View className="mt-3 flex-row gap-2">
                  <Button
                    variant="outline"
                    label={t('carRequest.create.viewExisting')}
                    onPress={() => router.replace(`/(customer)/requests/${similarQuery.data?.id}`)}
                    className="flex-1"
                  />
                  <Button
                    variant="secondary"
                    label={t('carRequest.create.createAnyway')}
                    onPress={() => setCreateAnyway(true)}
                    className="flex-1"
                  />
                </View>
              </CardContent>
            </Card>
          )}

          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.edit')}
              onPress={() => setStep('form')}
              className="flex-1"
            />
            <Button
              label={t('carRequest.create.submit')}
              onPress={submit}
              loading={createMutation.isPending}
              disabled={!!similarQuery.data && !createAnyway}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
