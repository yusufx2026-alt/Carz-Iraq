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

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

export default function CreateCarScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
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
    </Screen>
  );
}
