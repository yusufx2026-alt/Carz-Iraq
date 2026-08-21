<<<<<<< HEAD
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  Car,
  Check,
  ChevronRight,
  DollarSign,
  Fuel,
  Gauge,
  MapPin,
  Save,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useCar, useUpdateCarListing } from '@/features/cars/useCars';
import { useThemeColor } from '@/hooks/useThemeColor';
import type {
  BodyTypeEnum,
  CarConditionEnum,
  CurrencyEnum,
  DrivetrainEnum,
  FuelTypeEnum,
  TransmissionEnum,
} from '@/types/database.types';

const BODY_TYPES: BodyTypeEnum[] = [
  'SEDAN',
  'SUV',
  'COUPE',
  'HATCHBACK',
  'CROSSOVER',
  'PICKUP',
  'VAN',
  'CONVERTIBLE',
];

const FUEL_TYPES: FuelTypeEnum[] = ['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC'];
const TRANSMISSIONS: TransmissionEnum[] = ['AUTOMATIC', 'MANUAL'];
const CONDITIONS: CarConditionEnum[] = ['NEW', 'USED', 'CERTIFIED_PRE_OWNED'];
=======
import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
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
import { useCar } from '@/features/cars/useCars';
import { useSetCarFeatures, useUpdateCar } from '@/features/cars/useDealerCars';
import { useBrands, useFeatures, useModels } from '@/features/catalog/useCatalog';
import { useShowroomBranches } from '@/features/showrooms/useShowrooms';
import { carSchema, type CarInput } from '@/schemas/car.schema';
import type { CarDetail } from '@/services/cars.service';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';

const NO_BRANCH_VALUE = '__none__';
const FEATURE_CATEGORIES = ['COMFORT', 'SAFETY', 'TECHNOLOGY', 'EXTERIOR', 'PERFORMANCE'] as const;
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

export default function EditCarScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
<<<<<<< HEAD
  const { t } = useTranslation();
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const carQuery = useCar(id);
  const updateListingMutation = useUpdateCarListing();
  const car = carQuery.data;

  // Form State
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('2024');
  const [bodyType, setBodyType] = useState<BodyTypeEnum>('SUV');
  const [condition, setCondition] = useState<CarConditionEnum>('NEW');

  // Pricing
  const [priceAmount, setPriceAmount] = useState('');
  const [priceCurrency, setPriceCurrency] = useState<CurrencyEnum>('USD');
  const [isNegotiable, setIsNegotiable] = useState(true);

  // Technical Specs
  const [fuelType, setFuelType] = useState<FuelTypeEnum>('GASOLINE');
  const [transmission, setTransmission] = useState<TransmissionEnum>('AUTOMATIC');
  const [mileageKm, setMileageKm] = useState('0');
  const [exteriorColor, setExteriorColor] = useState('');
  const [interiorColor, setInteriorColor] = useState('');
  const [vin, setVin] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (car) {
      setTitle(car.title);
      setYear(String(car.year));
      setBodyType(car.body_type);
      setCondition(car.condition);
      setPriceAmount(String(car.price_amount));
      setPriceCurrency(car.price_currency);
      setIsNegotiable(car.is_negotiable);
      setFuelType(car.fuel_type);
      setTransmission(car.transmission);
      setMileageKm(String(car.mileage_km));
      setExteriorColor(car.exterior_color ?? '');
      setInteriorColor(car.interior_color ?? '');
      setVin(car.vin ?? '');
      setDescription(car.description ?? '');
    }
  }, [car]);

  const handleSubmit = () => {
    if (!id || !title.trim()) {
      toast.error('Validation', 'Please enter a title.');
      return;
    }
    const parsedPrice = parseFloat(priceAmount);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Validation', 'Please enter a valid price.');
      return;
    }

    updateListingMutation.mutate(
      {
        carId: id,
        updates: {
          title: title.trim(),
          year: parseInt(year, 10) || car?.year || 2024,
          body_type: bodyType,
          condition,
          price_amount: parsedPrice,
          price_currency: priceCurrency,
          is_negotiable: isNegotiable,
          fuel_type: fuelType,
          transmission,
          mileage_km: parseInt(mileageKm, 10) || 0,
          exterior_color: exteriorColor.trim() || null,
          interior_color: interiorColor.trim() || null,
          vin: vin.trim() || null,
          description: description.trim() || null,
        },
      },
      {
        onSuccess: () => {
          toast.success(t('common.save'), 'Vehicle listing updated successfully.');
          router.back();
        },
      },
    );
  };

  if (carQuery.isLoading) {
    return (
      <Screen edges={['bottom']}>
        <Stack.Screen options={{ headerShown: true, title: 'Edit Vehicle' }} />
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Edit Listing',
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">Basic Information</Text>

          <Input
            label="Listing Title *"
            value={title}
            onChangeText={setTitle}
            placeholder="Vehicle title"
          />

          <View className="flex-row gap-2">
            <View className="flex-1">
              <Input
                label="Year *"
                value={year}
                onChangeText={setYear}
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1">
              <Input
                label="Mileage (km) *"
                value={mileageKm}
                onChangeText={setMileageKm}
                keyboardType="numeric"
              />
            </View>
          </View>
        </Card>

        {/* Pricing */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">Pricing</Text>

          <View className="flex-row gap-2">
            <View className="flex-2">
              <Input
                label="Price Amount *"
                value={priceAmount}
                onChangeText={setPriceAmount}
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-sm font-semibold">Currency</Text>
              <View className="flex-row rounded-xl border border-border bg-muted p-1">
                {(['USD', 'IQD'] as CurrencyEnum[]).map((cur) => (
                  <TouchableOpacity
                    key={cur}
                    onPress={() => setPriceCurrency(cur)}
                    className={`flex-1 py-2 items-center rounded-lg ${
                      priceCurrency === cur ? 'bg-card shadow-xs' : ''
                    }`}
                  >
                    <Text className={`text-xs font-bold ${priceCurrency === cur ? 'text-primary' : 'text-muted-foreground'}`}>
                      {cur}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View className="flex-row items-center justify-between p-3 rounded-xl bg-muted/40">
            <Text className="font-medium">Price is Negotiable</Text>
            <Switch value={isNegotiable} onValueChange={setIsNegotiable} />
          </View>
        </Card>

        {/* Details & Options */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">Details & Colors</Text>

          <View className="flex-row gap-2">
            <View className="flex-1">
              <Input
                label="Exterior Color"
                value={exteriorColor}
                onChangeText={setExteriorColor}
              />
            </View>
            <View className="flex-1">
              <Input
                label="Interior Color"
                value={interiorColor}
                onChangeText={setInteriorColor}
              />
            </View>
          </View>

          <Input
            label="VIN / Chassis"
            value={vin}
            onChangeText={setVin}
          />

          <TextArea
            label="Vehicle Description"
            value={description}
            onChangeText={setDescription}
          />
        </Card>

        <Button
          label="Save Changes"
          loading={updateListingMutation.isPending}
          onPress={handleSubmit}
        />
      </ScrollView>
    </Screen>
=======
  const carQuery = useCar(id);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerCars.form.editTitle') }} />
      <QueryBoundary query={carQuery}>{(car) => <EditCarForm car={car} />}</QueryBoundary>
    </Screen>
  );
}

/**
 * A separate component (not an inline render inside QueryBoundary's own
 * callback) so useForm's defaultValues can be computed synchronously from
 * the already-loaded `car` prop -- no effect-driven reset() needed, which
 * would otherwise mean calling setState from inside a useEffect purely to
 * mirror data the query already has (flagged by
 * react-hooks/set-state-in-effect, and the React docs' own "you might not
 * need an effect" guidance).
 */
function EditCarForm({ car }: { car: CarDetail }) {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const updateMutation = useUpdateCar(car.id);
  const setFeaturesMutation = useSetCarFeatures(car.id);
  const featuresQuery = useFeatures();

  const [branchId, setBranchId] = useState(car.branch_id ?? NO_BRANCH_VALUE);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CarInput>({
    resolver: zodResolver(carSchema),
    defaultValues: {
      brandId: car.brand_id,
      modelId: car.model_id,
      title: car.title,
      description: car.description ?? '',
      condition: car.condition,
      year: car.year,
      mileageKm: car.mileage_km,
      priceAmount: car.price_amount,
      priceCurrency: car.price_currency,
      isPriceNegotiable: car.is_price_negotiable,
      exteriorColor: car.exterior_color ?? '',
      interiorColor: car.interior_color ?? '',
      vin: car.vin ?? '',
      fuelType: car.fuel_type ?? undefined,
      transmission: car.transmission ?? undefined,
      drivetrain: car.drivetrain ?? undefined,
      bodyType: car.body_type ?? undefined,
      featureIds: car.features.map((feature) => feature.id),
    },
  });

  const brandId = useWatch({ control, name: 'brandId' });
  const featureIds = useWatch({ control, name: 'featureIds' }) ?? [];
  const brandsQuery = useBrands();
  const modelsQuery = useModels(brandId);
  const branchesQuery = useShowroomBranches(car.showroom_id);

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
  const branchOptions: SelectOption[] = [
    { label: t('dealerCars.form.noBranchPreference'), value: NO_BRANCH_VALUE },
    ...(branchesQuery.data ?? []).map((branch) => ({ label: branch.name, value: branch.id })),
  ];

  const toggleFeature = (featureId: string, checked: boolean) => {
    const current = getValues('featureIds') ?? [];
    const nextIds = checked ? [...current, featureId] : current.filter((fid) => fid !== featureId);
    setValue('featureIds', nextIds);
  };

  const numericField = (
    value: number | undefined,
    onChange: (value: number | undefined) => void,
  ) => ({
    value: value != null ? String(value) : '',
    onChangeText: (text: string) => onChange(text.trim() === '' ? undefined : Number(text)),
  });

  const submit = handleSubmit(async (values) => {
    try {
      await updateMutation.mutateAsync({
        branchId: branchId === NO_BRANCH_VALUE ? null : branchId,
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
      await setFeaturesMutation.mutateAsync(values.featureIds ?? []);
      toast.success(t('dealerCars.form.savedTitle'), t('dealerCars.form.savedBody'));
      router.back();
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    }
  });

  return (
    <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
      <Controller
        control={control}
        name="title"
        render={({ field }) => (
          <Input
            label={t('dealerCars.form.listingTitle')}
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

      <Separator />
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

      <Separator />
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

      <Separator />
      <Select
        label={t('dealerCars.form.branch')}
        options={branchOptions}
        value={branchId}
        onChange={setBranchId}
      />

      <Separator />
      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <TextArea
            label={t('dealerCars.form.description')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            maxLength={5000}
            rows={6}
          />
        )}
      />

      <Separator />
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

      <Button
        label={t('common.save')}
        onPress={() => void submit()}
        loading={updateMutation.isPending || setFeaturesMutation.isPending}
        className="mt-2"
      />
    </ScrollView>
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  );
}
