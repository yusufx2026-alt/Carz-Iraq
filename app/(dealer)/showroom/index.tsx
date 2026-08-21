import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import {
  Clock,
  Globe,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Store,
} from 'lucide-react-native';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import {
  useShowroomDetails,
  useUpdateShowroomDetails,
} from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function DealerShowroomProfileScreen() {
  const { t } = useTranslation();
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const showroomQuery = useShowroomDetails(showroomId);
  const updateShowroomMutation = useUpdateShowroomDetails(showroomId ?? '');

  const showroom = showroomQuery.data;

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  useEffect(() => {
    if (showroom) {
      setName(showroom.name ?? '');
      setDescription(showroom.description ?? '');
      setPhone(showroom.phone ?? '');
      setWhatsapp(showroom.whatsapp_number ?? '');
      setEmail(showroom.email ?? '');
      setLogoUrl(showroom.logo_url ?? '');
      setCoverUrl(showroom.cover_image_url ?? '');
    }
  }, [showroom]);

  const handleSave = () => {
    if (!showroomId) return;
    updateShowroomMutation.mutate(
      {
        name: name.trim(),
        description: description.trim() || null,
        phone: phone.trim() || null,
        whatsapp_number: whatsapp.trim() || null,
        email: email.trim() || null,
        logo_url: logoUrl.trim() || null,
        cover_image_url: coverUrl.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success(t('common.save'), 'Showroom profile updated successfully.');
        },
        onError: () => {
          toast.error(t('errors.title'), 'Failed to update showroom.');
        },
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.showroomManagement.title'),
        }}
      />

      {showroomQuery.isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
          {/* Cover & Logo Preview */}
          <Card className="overflow-hidden p-0">
            <View className="relative h-40 w-full bg-slate-800">
              {coverUrl ? (
                <Image source={{ uri: coverUrl }} style={{ flex: 1 }} contentFit="cover" />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <ImageIcon size={32} color="#64748B" />
                  <Text className="text-slate-400 text-xs mt-1">No cover image</Text>
                </View>
              )}

              {/* Showroom Logo Overlay */}
              <View className="absolute bottom-2 left-4 h-16 w-16 rounded-2xl bg-card border-2 border-card overflow-hidden shadow-md items-center justify-center">
                {logoUrl ? (
                  <Image source={{ uri: logoUrl }} style={{ width: 64, height: 64 }} contentFit="cover" />
                ) : (
                  <Store size={24} color={primaryColor} />
                )}
              </View>
            </View>

            <View className="p-4 pt-4 gap-1">
              <View className="flex-row items-center justify-between">
                <Text variant="title" className="font-bold">{name || 'Showroom Name'}</Text>
                <Badge
                  variant={showroom?.status === 'APPROVED' ? 'default' : 'secondary'}
                  label={showroom?.status === 'APPROVED' ? t('dealer.showroomManagement.verifiedBadge') : 'In Review'}
                />
              </View>
              <Text variant="caption">
                {t('dealer.showroomManagement.rating', {
                  rating: showroom?.rating_average ?? 5.0,
                  count: showroom?.rating_count ?? 0,
                })}
              </Text>
            </View>
          </Card>

          {/* Form Fields */}
          <Card className="p-4 gap-3">
            <Text variant="heading" className="font-bold">Basic Information</Text>

            <Input
              label={t('dealer.showroomManagement.name')}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Al-Mansour Luxury Motors"
            />

            <TextArea
              label={t('dealer.showroomManagement.description')}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe your dealership, specialties, warranties offered…"
            />

            <Input
              label={t('dealer.showroomManagement.phone')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+964 7XX XXX XXXX"
            />

            <Input
              label={t('dealer.showroomManagement.whatsapp')}
              value={whatsapp}
              onChangeText={setWhatsapp}
              keyboardType="phone-pad"
              placeholder="+964 7XX XXX XXXX"
            />

            <Input
              label={t('dealer.showroomManagement.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              placeholder="sales@showroom.iq"
            />
          </Card>

          {/* Media Links */}
          <Card className="p-4 gap-3">
            <Text variant="heading" className="font-bold">Branding & Media Assets</Text>

            <Input
              label={t('dealer.showroomManagement.logoUrl')}
              value={logoUrl}
              onChangeText={setLogoUrl}
              placeholder="https://example.com/logo.png"
            />

            <Input
              label={t('dealer.showroomManagement.coverUrl')}
              value={coverUrl}
              onChangeText={setCoverUrl}
              placeholder="https://example.com/cover-banner.jpg"
            />
          </Card>

          <Button
            label={t('dealer.showroomManagement.saveChanges')}
            loading={updateShowroomMutation.isPending}
            onPress={handleSave}
          />
        </ScrollView>
      )}
    </Screen>
  );
}
