<<<<<<< HEAD
import { Stack, router } from 'expo-router';
import {
  Car,
  Check,
  ChevronRight,
  DollarSign,
  Fuel,
  Gauge,
  Info,
  MapPin,
  Palette,
  Plus,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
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
=======
import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
<<<<<<< HEAD
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useBrands, useCreateCarListing, useModels } from '@/features/cars/useCars';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useShowroomBranches } from '@/features/dealers/useDealers';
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
const DRIVETRAINS: DrivetrainEnum[] = ['FWD', 'RWD', 'AWD', '4WD'];
const GOVERNORATES = [
  'Baghdad',
  'Erbil',
  'Basra',
  'Sulaymaniyah',
  'Duhok',
  'Kirkuk',
  'Najaf',
  'Karbala',
  'Nineveh',
  'Anbar',
];
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

export default function CreateCarScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
<<<<<<< HEAD
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const brandsQuery = useBrands();
  const branchesQuery = useShowroomBranches(showroomId);
  const createListingMutation = useCreateCarListing();

  // Form State
  const [title, setTitle] = useState('');
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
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
  const [drivetrain, setDrivetrain] = useState<DrivetrainEnum>('AWD');
  const [mileageKm, setMileageKm] = useState('0');
  const [exteriorColor, setExteriorColor] = useState('Black');
  const [interiorColor, setInteriorColor] = useState('Beige');
  const [vin, setVin] = useState('');
  const [description, setDescription] = useState('');

  // Location
  const [governorate, setGovernorate] = useState('Baghdad');
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  // Selector Modals
  const [brandModalVisible, setBrandModalVisible] = useState(false);
  const [modelModalVisible, setModelModalVisible] = useState(false);

  const modelsQuery = useModels(selectedBrandId ?? undefined);
  const brands = brandsQuery.data ?? [];
  const models = modelsQuery.data ?? [];

  const selectedBrand = brands.find((b) => b.id === selectedBrandId);
  const selectedModel = models.find((m) => m.id === selectedModelId);

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error('Validation', 'Please enter a listing title.');
      return;
    }
    if (!selectedBrandId || !selectedModelId) {
      toast.error('Validation', 'Please select a brand and model.');
      return;
    }
    const parsedPrice = parseFloat(priceAmount);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Validation', 'Please enter a valid price amount.');
      return;
    }
    const parsedYear = parseInt(year, 10);
    if (isNaN(parsedYear) || parsedYear < 1980 || parsedYear > new Date().getFullYear() + 2) {
      toast.error('Validation', 'Please enter a valid model year.');
      return;
    }
    if (!showroomId || !userId) {
      toast.error('Authentication', 'Showroom or user session missing.');
      return;
    }

    createListingMutation.mutate(
      {
        showroom_id: showroomId,
        branch_id: selectedBranchId,
        created_by: userId,
        title: title.trim(),
        brand_id: selectedBrandId,
        model_id: selectedModelId,
        year: parsedYear,
        body_type: bodyType,
        condition,
        price_amount: parsedPrice,
        price_currency: priceCurrency,
        is_negotiable: isNegotiable,
        fuel_type: fuelType,
        transmission,
        drivetrain,
        mileage_km: parseInt(mileageKm, 10) || 0,
        exterior_color: exteriorColor.trim() || null,
        interior_color: interiorColor.trim() || null,
        vin: vin.trim() || null,
        description: description.trim() || null,
        governorate,
        status: 'PENDING_REVIEW',
      },
      {
        onSuccess: (newCar) => {
          toast.success(t('common.save'), 'Vehicle listing submitted for review!');
          router.replace('/(dealer)/(tabs)/vehicles');
        },
        onError: (err: any) => {
          toast.error(t('errors.title'), err.message ?? 'Failed to create listing.');
        },
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.addVehicle.title'),
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
        {/* Section 1: Basic Information */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">
            {t('dealer.addVehicle.step1')}
          </Text>

          <Input
            label="Listing Title *"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. 2024 Toyota Land Cruiser VXR Twin Turbo"
          />

          {/* Brand & Model Selectors */}
          <View className="gap-2">
            <Text className="text-sm font-semibold">Make & Model *</Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => setBrandModalVisible(true)}
                className="flex-1 flex-row items-center justify-between p-3 rounded-xl border border-border bg-card"
              >
                <Text className={selectedBrand ? 'font-bold' : 'text-muted-foreground'}>
                  {selectedBrand?.name ?? 'Select Brand'}
                </Text>
                <ChevronRight size={16} color={mutedColor} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (!selectedBrandId) {
                    toast.info('Info', 'Please select a brand first.');
                    return;
                  }
                  setModelModalVisible(true);
                }}
                className="flex-1 flex-row items-center justify-between p-3 rounded-xl border border-border bg-card"
              >
                <Text className={selectedModel ? 'font-bold' : 'text-muted-foreground'}>
                  {selectedModel?.name ?? 'Select Model'}
                </Text>
                <ChevronRight size={16} color={mutedColor} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Year & Condition */}
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Input
                label="Year *"
                value={year}
                onChangeText={setYear}
                keyboardType="numeric"
                placeholder="2024"
              />
            </View>
            <View className="flex-1">
              <Input
                label="Mileage (km) *"
                value={mileageKm}
                onChangeText={setMileageKm}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
          </View>

          {/* Condition Chips */}
          <View className="gap-1.5 mt-1">
            <Text className="text-sm font-semibold">Condition</Text>
            <View className="flex-row gap-2">
              {CONDITIONS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCondition(c)}
                  className={`flex-1 py-2 rounded-xl border items-center ${
                    condition === c ? 'bg-primary border-primary' : 'bg-muted border-border'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${condition === c ? 'text-white' : 'text-foreground'}`}>
                    {c.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Body Type Chips */}
          <View className="gap-1.5 mt-1">
            <Text className="text-sm font-semibold">Body Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {BODY_TYPES.map((bt) => (
                <TouchableOpacity
                  key={bt}
                  onPress={() => setBodyType(bt)}
                  className={`px-3.5 py-1.5 rounded-xl border ${
                    bodyType === bt ? 'bg-primary border-primary' : 'bg-muted border-border'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${bodyType === bt ? 'text-white' : 'text-foreground'}`}>
                    {bt}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Card>

        {/* Section 2: Pricing & Currency */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">
            {t('dealer.addVehicle.step2')}
          </Text>

          <View className="flex-row gap-2">
            <View className="flex-2">
              <Input
                label="Price Amount *"
                value={priceAmount}
                onChangeText={setPriceAmount}
                keyboardType="numeric"
                placeholder="e.g. 75000"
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

        {/* Section 3: Technical Specifications */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">
            {t('dealer.addVehicle.step3')}
          </Text>

          {/* Transmission & Fuel */}
          <View className="gap-2">
            <Text className="text-sm font-semibold">Fuel Type</Text>
            <View className="flex-row gap-2">
              {FUEL_TYPES.map((ft) => (
                <TouchableOpacity
                  key={ft}
                  onPress={() => setFuelType(ft)}
                  className={`flex-1 py-2 rounded-xl border items-center ${
                    fuelType === ft ? 'bg-primary border-primary' : 'bg-muted border-border'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${fuelType === ft ? 'text-white' : 'text-foreground'}`}>
                    {ft}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="flex-row gap-2 mt-1">
            <View className="flex-1 gap-1">
              <Text className="text-sm font-semibold">Transmission</Text>
              <View className="flex-row gap-1">
                {TRANSMISSIONS.map((tr) => (
                  <TouchableOpacity
                    key={tr}
                    onPress={() => setTransmission(tr)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      transmission === tr ? 'bg-primary border-primary' : 'bg-muted border-border'
                    }`}
                  >
                    <Text className={`text-xs font-semibold ${transmission === tr ? 'text-white' : 'text-foreground'}`}>
                      {tr}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="flex-1 gap-1">
              <Text className="text-sm font-semibold">Drivetrain</Text>
              <View className="flex-row gap-1">
                {DRIVETRAINS.map((dr) => (
                  <TouchableOpacity
                    key={dr}
                    onPress={() => setDrivetrain(dr)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      drivetrain === dr ? 'bg-primary border-primary' : 'bg-muted border-border'
                    }`}
                  >
                    <Text className={`text-xs font-semibold ${drivetrain === dr ? 'text-white' : 'text-foreground'}`}>
                      {dr}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Colors & VIN */}
          <View className="flex-row gap-2 mt-1">
            <View className="flex-1">
              <Input
                label="Exterior Color"
                value={exteriorColor}
                onChangeText={setExteriorColor}
                placeholder="Black"
              />
            </View>
            <View className="flex-1">
              <Input
                label="Interior Color"
                value={interiorColor}
                onChangeText={setInteriorColor}
                placeholder="Beige"
              />
            </View>
          </View>

          <Input
            label="VIN / Chassis Number (Optional)"
            value={vin}
            onChangeText={setVin}
            placeholder="17-character VIN"
          />

          <TextArea
            label="Vehicle Description & Options"
            value={description}
            onChangeText={setDescription}
            placeholder="Key features: Sunroof, 360 camera, adaptive cruise, Iraqi inspection certified..."
          />
        </Card>

        {/* Section 4: Location */}
        <Card className="p-4 gap-3">
          <Text variant="heading" className="font-bold">Location & Branch</Text>

          <View className="gap-2">
            <Text className="text-sm font-semibold">Governorate *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {GOVERNORATES.map((gov) => (
                <TouchableOpacity
                  key={gov}
                  onPress={() => setGovernorate(gov)}
                  className={`px-3.5 py-1.5 rounded-xl border ${
                    governorate === gov ? 'bg-primary border-primary' : 'bg-muted border-border'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${governorate === gov ? 'text-white' : 'text-foreground'}`}>
                    {gov}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Card>

        <Button
          label="Publish Vehicle Listing"
          loading={createListingMutation.isPending}
          onPress={handleSubmit}
          className="mt-2"
        />
      </ScrollView>

      {/* Brand Selection Modal */}
      <Modal visible={brandModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="h-[75%] rounded-t-3xl bg-card p-5 gap-3">
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <Text variant="title" className="font-bold">Select Make / Brand</Text>
              <Button size="sm" variant="ghost" label="Close" onPress={() => setBrandModalVisible(false)} />
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="gap-2 pb-6">
              {brands.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => {
                    setSelectedBrandId(b.id);
                    setSelectedModelId(null);
                    setBrandModalVisible(false);
                  }}
                  className={`p-3 rounded-xl border flex-row items-center justify-between ${
                    selectedBrandId === b.id ? 'bg-primary/10 border-primary' : 'border-border bg-card'
                  }`}
                >
                  <Text className="font-bold text-base">{b.name}</Text>
                  {selectedBrandId === b.id && <Check size={18} color={primaryColor} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Model Selection Modal */}
      <Modal visible={modelModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="h-[75%] rounded-t-3xl bg-card p-5 gap-3">
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <Text variant="title" className="font-bold">Select Model</Text>
              <Button size="sm" variant="ghost" label="Close" onPress={() => setModelModalVisible(false)} />
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="gap-2 pb-6">
              {models.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => {
                    setSelectedModelId(m.id);
                    setModelModalVisible(false);
                  }}
                  className={`p-3 rounded-xl border flex-row items-center justify-between ${
                    selectedModelId === m.id ? 'bg-primary/10 border-primary' : 'border-border bg-card'
                  }`}
                >
                  <Text className="font-bold text-base">{m.name}</Text>
                  {selectedModelId === m.id && <Check size={18} color={primaryColor} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
