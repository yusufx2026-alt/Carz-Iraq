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

export default function EditCarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
  );
}
