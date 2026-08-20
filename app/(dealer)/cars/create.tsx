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
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import {
  BODY_TYPES,
  CONDITION_TYPES,
  DRIVETRAIN_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
} from '@/constants/statuses';
import { useAuth } from '@/features/auth/useAuth';
import { useCreateDraftCar } from '@/features/cars/useDealerCars';
import { useBrands, useFeatures, useModels } from '@/features/catalog/useCatalog';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useShowroomBranches, useShowroomsByIds } from '@/features/showrooms/useShowrooms';
import { carSchema, type CarInput } from '@/schemas/car.schema';
import { setCarFeatures } from '@/services/cars.service';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';

type Step = 'basicInfo' | 'specs' | 'pricing' | 'features' | 'location' | 'description' | 'preview';
const STEPS: Step[] = [
  'basicInfo',
  'specs',
  'pricing',
  'features',
  'location',
  'description',
  'preview',
];

const NO_BRANCH_VALUE = '__none__';
const FEATURE_CATEGORIES = ['COMFORT', 'SAFETY', 'TECHNOLOGY', 'EXTERIOR', 'PERFORMANCE'] as const;

export default function CreateCarScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const { activeShowroomId, showroomIds } = useActiveShowroomId();
  const [step, setStep] = useState<Step>('basicInfo');
  // Not seeded from activeShowroomId at mount -- that query can still be
  // pending then, which would freeze this at null forever (a useState
  // initializer only runs once). Left unset until the dealer explicitly
  // picks a showroom (multi-showroom case); the single-showroom case reads
  // activeShowroomId directly at the point of use instead.
  const [manualShowroomId, setManualShowroomId] = useState<string | null>(null);
  const selectedShowroomId = manualShowroomId ?? activeShowroomId;
  const [selectedBranchId, setSelectedBranchId] = useState<string>(NO_BRANCH_VALUE);

  const createMutation = useCreateDraftCar();

  const {
    control,
    trigger,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<CarInput>({
    resolver: zodResolver(carSchema),
    defaultValues: { isPriceNegotiable: true, featureIds: [], priceCurrency: 'IQD' },
  });

  const brandId = useWatch({ control, name: 'brandId' });
  const featureIds = useWatch({ control, name: 'featureIds' }) ?? [];

  const brandsQuery = useBrands();
  const modelsQuery = useModels(brandId);
  const featuresQuery = useFeatures();
  const showroomsQuery = useShowroomsByIds(showroomIds);
  const branchesQuery = useShowroomBranches(selectedShowroomId ?? '');

  const brandOptions: SelectOption[] = (brandsQuery.data ?? []).map((brand) => ({
    label: brand.name,
    value: brand.id,
  }));
  const modelOptions: SelectOption[] = (modelsQuery.data ?? []).map((model) => ({
    label: model.name,
    value: model.id,
  }));
  const conditionOptions: SelectOption[] = CONDITION_TYPES.map((code) => ({
    label: t(`car.condition_.${code}`),
    value: code,
  }));
  const bodyTypeOptions: SelectOption[] = BODY_TYPES.map((code) => ({
    label: t(`bodyTypes.${code}`),
    value: code,
  }));
  const fuelTypeOptions: SelectOption[] = FUEL_TYPES.map((code) => ({
    label: t(`fuelTypes.${code}`),
    value: code,
  }));
  const transmissionOptions: SelectOption[] = TRANSMISSION_TYPES.map((code) => ({
    label: t(`transmissionTypes.${code}`),
    value: code,
  }));
  const drivetrainOptions: SelectOption[] = DRIVETRAIN_TYPES.map((code) => ({
    label: t(`drivetrainTypes.${code}`),
    value: code,
  }));
  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((code) => ({
    label: code,
    value: code,
  }));
  const showroomOptions: SelectOption[] = (showroomsQuery.data ?? []).map((showroom) => ({
    label: showroom.name,
    value: showroom.id,
  }));
  const branchOptions: SelectOption[] = [
    { label: t('dealerCars.form.noBranchPreference'), value: NO_BRANCH_VALUE },
    ...(branchesQuery.data ?? []).map((branch) => ({ label: branch.name, value: branch.id })),
  ];

  const brandName = brandOptions.find((option) => option.value === brandId)?.label ?? '';
  const modelName =
    modelOptions.find((option) => option.value === getValues('modelId'))?.label ?? '';
  const showroomName =
    showroomOptions.find((option) => option.value === selectedShowroomId)?.label ?? '';

  const goNext = async (fields: (keyof CarInput)[], next: Step) => {
    const valid = fields.length === 0 || (await trigger(fields));
    if (valid) setStep(next);
  };

  const toggleFeature = (featureId: string, checked: boolean) => {
    const current = getValues('featureIds') ?? [];
    const nextIds = checked ? [...current, featureId] : current.filter((id) => id !== featureId);
    setValue('featureIds', nextIds);
  };

  const submit = async () => {
    if (!userId || !selectedShowroomId) return;
    const values = getValues();
    try {
      const car = await createMutation.mutateAsync({
        showroomId: selectedShowroomId,
        branchId: selectedBranchId === NO_BRANCH_VALUE ? null : selectedBranchId,
        createdBy: userId,
        brandId: values.brandId,
        modelId: values.modelId,
        title: values.title,
        description: values.description || null,
        condition: values.condition,
        year: values.year,
        mileageKm: values.mileageKm,
        priceAmount: values.priceAmount,
        priceCurrency: values.priceCurrency,
        isPriceNegotiable: values.isPriceNegotiable,
        exteriorColor: values.exteriorColor || null,
        interiorColor: values.interiorColor || null,
        vin: values.vin || null,
        fuelType: values.fuelType ?? null,
        transmission: values.transmission ?? null,
        drivetrain: values.drivetrain ?? null,
        bodyType: values.bodyType ?? null,
      });

      if (values.featureIds && values.featureIds.length > 0) {
        await setCarFeatures(car.id, values.featureIds);
      }

      toast.success(t('dealerCars.form.createdTitle'), t('dealerCars.form.createdBody'));
      router.replace(`/(dealer)/cars/${car.id}`);
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    }
  };

  const numericField = (
    value: number | undefined,
    onChange: (value: number | undefined) => void,
  ) => ({
    value: value != null ? String(value) : '',
    onChangeText: (text: string) => onChange(text.trim() === '' ? undefined : Number(text)),
  });

  const stepIndex = STEPS.indexOf(step);

  return (
    <Screen edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerCars.form.title') }} />
      <View className="flex-row gap-1.5 pt-3">
        {STEPS.map((s, index) => (
          <View
            key={s}
            className={`h-1 flex-1 rounded-full ${index <= stepIndex ? 'bg-primary' : 'bg-muted'}`}
          />
        ))}
      </View>

      {step === 'basicInfo' && (
        <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerCars.steps.basicInfo')}</Text>
          <Controller
            control={control}
            name="title"
            render={({ field }) => (
              <Input
                label={t('dealerCars.form.listingTitle')}
                placeholder={t('dealerCars.form.listingTitlePlaceholder')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                error={errors.title?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="brandId"
            render={({ field }) => (
              <Select
                label={t('car.brand')}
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
                label={t('car.model')}
                placeholder={t('carRequest.fields.modelPlaceholder')}
                options={modelOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.modelId?.message}
                disabled={!brandId}
              />
            )}
          />
          <Controller
            control={control}
            name="condition"
            render={({ field }) => (
              <Select
                label={t('car.condition')}
                options={conditionOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.condition?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="year"
            render={({ field }) => (
              <Input
                label={t('car.year')}
                keyboardType="numeric"
                error={errors.year?.message}
                {...numericField(field.value, field.onChange)}
              />
            )}
          />
          <Button
            label={t('common.next')}
            onPress={() =>
              void goNext(['title', 'brandId', 'modelId', 'condition', 'year'], 'specs')
            }
            className="mt-2"
          />
        </ScrollView>
      )}

      {step === 'specs' && (
        <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerCars.steps.specs')}</Text>
          <Controller
            control={control}
            name="mileageKm"
            render={({ field }) => (
              <Input
                label={t('car.mileage')}
                keyboardType="numeric"
                error={errors.mileageKm?.message}
                {...numericField(field.value, field.onChange)}
              />
            )}
          />
          <Controller
            control={control}
            name="bodyType"
            render={({ field }) => (
              <Select
                label={t('car.bodyType')}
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
                label={t('car.fuelType')}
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
                label={t('car.transmission')}
                placeholder={t('common.any')}
                options={transmissionOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="drivetrain"
            render={({ field }) => (
              <Select
                label={t('car.drivetrain')}
                placeholder={t('common.any')}
                options={drivetrainOptions}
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
                label={t('car.exteriorColor')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="interiorColor"
            render={({ field }) => (
              <Input
                label={t('car.interiorColor')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="vin"
            render={({ field }) => (
              <Input
                label={t('dealerCars.form.vin')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                autoCapitalize="characters"
              />
            )}
          />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('basicInfo')}
              className="flex-1"
            />
            <Button
              label={t('common.next')}
              onPress={() => void goNext(['mileageKm'], 'pricing')}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'pricing' && (
        <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerCars.steps.pricing')}</Text>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="priceAmount"
                render={({ field }) => (
                  <Input
                    label={t('car.price')}
                    keyboardType="numeric"
                    error={errors.priceAmount?.message}
                    {...numericField(field.value, field.onChange)}
                  />
                )}
              />
            </View>
            <View className="w-28">
              <Controller
                control={control}
                name="priceCurrency"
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
            name="isPriceNegotiable"
            render={({ field }) => (
              <View className="flex-row items-center justify-between rounded-md border border-border p-4">
                <Text>{t('car.negotiable')}</Text>
                <Switch value={field.value} onValueChange={field.onChange} />
              </View>
            )}
          />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('specs')}
              className="flex-1"
            />
            <Button
              label={t('common.next')}
              onPress={() => void goNext(['priceAmount', 'priceCurrency'], 'features')}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'features' && (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Text variant="heading">{t('car.features')}</Text>
          {FEATURE_CATEGORIES.map((category) => {
            const inCategory = (featuresQuery.data ?? []).filter(
              (feature) => feature.category === category,
            );
            if (inCategory.length === 0) return null;
            return (
              <View key={category} className="gap-2">
                <Text variant="label">{t(`dealerCars.featureCategories.${category}`)}</Text>
                {inCategory.map((feature) => (
                  <View key={feature.id} className="flex-row items-center gap-3 py-1">
                    <Checkbox
                      checked={featureIds.includes(feature.id)}
                      onCheckedChange={(checked) => toggleFeature(feature.id, checked)}
                    />
                    <Text>{language === 'ar' ? feature.name_ar : feature.name_en}</Text>
                  </View>
                ))}
              </View>
            );
          })}
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('pricing')}
              className="flex-1"
            />
            <Button
              label={t('common.next')}
              onPress={() => setStep('location')}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'location' && (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Text variant="heading">{t('dealerCars.steps.location')}</Text>
          {showroomIds.length > 1 && (
            <Select
              label={t('dealerCars.form.showroom')}
              options={showroomOptions}
              value={selectedShowroomId ?? undefined}
              onChange={setManualShowroomId}
            />
          )}
          <Select
            label={t('dealerCars.form.branch')}
            options={branchOptions}
            value={selectedBranchId}
            onChange={setSelectedBranchId}
          />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('features')}
              className="flex-1"
            />
            <Button
              label={t('common.next')}
              onPress={() => setStep('description')}
              disabled={!selectedShowroomId}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'description' && (
        <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerCars.steps.description')}</Text>
          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <TextArea
                label={t('dealerCars.form.description')}
                placeholder={t('dealerCars.form.descriptionPlaceholder')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                maxLength={5000}
                rows={6}
              />
            )}
          />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('location')}
              className="flex-1"
            />
            <Button
              label={t('dealerCars.form.preview')}
              onPress={() => setStep('preview')}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'preview' && (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Text variant="title">{t('dealerCars.form.reviewTitle')}</Text>
          <Card>
            <CardContent>
              <Text variant="heading">{getValues('title')}</Text>
              <Text variant="caption">
                {brandName} {modelName} · {getValues('year')}
              </Text>
              <View className="flex-row flex-wrap gap-2 pt-2">
                <Badge variant="secondary" label={t(`car.condition_.${getValues('condition')}`)} />
                {getValues('bodyType') && (
                  <Badge variant="secondary" label={t(`bodyTypes.${getValues('bodyType')!}`)} />
                )}
                {getValues('fuelType') && (
                  <Badge variant="secondary" label={t(`fuelTypes.${getValues('fuelType')!}`)} />
                )}
              </View>
              <Separator className="my-3" />
              <Text variant="heading" className="text-primary">
                {getValues('priceAmount')} {getValues('priceCurrency')}
              </Text>
              <Separator className="my-3" />
              <Text variant="caption">{showroomName}</Text>
              {getValues('description') ? (
                <>
                  <Separator className="my-3" />
                  <Text variant="caption">{getValues('description')}</Text>
                </>
              ) : null}
            </CardContent>
          </Card>

          <View className="flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('description')}
              className="flex-1"
            />
            <Button
              label={t('dealerCars.form.saveDraft')}
              onPress={() => void submit()}
              loading={createMutation.isPending}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
