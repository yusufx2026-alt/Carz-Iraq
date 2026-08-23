import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { Camera, IdCard, Phone, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useUpdateProfile, useUploadAvatar } from '@/features/auth/useProfile';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';
import { toAppError } from '@/utils/errors';

export default function DealerEditProfileScreen() {
  const { t } = useTranslation();
  const { userId, profile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const updateProfileMutation = useUpdateProfile(userId);
  const uploadAvatarMutation = useUploadAvatar(userId);
  const primaryForeground = useThemeColor('primaryForeground');
  const mutedColor = useThemeColor('mutedForeground');

  const uploadFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.error(t('common.photoPermissionTitle'), t('common.photoPermissionBody'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;
    uploadAvatarMutation.mutate(
      { uri: asset.uri, mimeType: asset.mimeType },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  const uploadFromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.error(t('common.photoPermissionTitle'), t('common.photoPermissionBody'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;
    uploadAvatarMutation.mutate(
      { uri: asset.uri, mimeType: asset.mimeType },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  const removePhoto = () => {
    if (!userId) return;
    updateProfileMutation.mutate(
      { avatar_url: null },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  const changePhoto = () => {
    const options = [
      { label: t('profileEdit.takePhoto'), onPress: uploadFromCamera },
      { label: t('profileEdit.chooseFromLibrary'), onPress: uploadFromLibrary },
      ...(profile?.avatar_url
        ? [{ label: t('profileEdit.removePhoto'), onPress: removePhoto, style: 'destructive' as const }]
        : []),
      { label: t('common.cancel'), onPress: () => {}, style: 'cancel' as const },
    ];
    Alert.alert(t('profileEdit.changePhoto'), undefined, options);
  };

  const save = () => {
    if (!userId) return;
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert(t('profileEdit.requiredTitle'), t('profileEdit.requiredBody'));
      return;
    }
    updateProfileMutation.mutate(
      { full_name: fullName.trim() || null, phone: phone.trim() || null },
      {
        onSuccess: () => {
          toast.success(t('profileEdit.savedTitle'), t('profileEdit.savedBody'));
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const isBusy = uploadAvatarMutation.isPending || updateProfileMutation.isPending;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('profileEdit.title') }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        className="flex-1"
      >
        <ScrollView contentContainerClassName="items-center gap-6 pb-10 pt-6">
          <Pressable
            onPress={changePhoto}
            disabled={isBusy}
            accessibilityRole="button"
            accessibilityLabel={t('profileEdit.changePhoto')}
          >
            <View className="rounded-full border-4 border-primary/15 p-1">
              <Avatar uri={getAvatarUrl(profile?.avatar_url)} name={profile?.full_name} size={96} />
            </View>
            <View
              className="absolute items-center justify-center rounded-full bg-primary p-2 shadow-sm"
              style={{ bottom: 0, insetInlineEnd: 0 }}
            >
              <Camera size={15} color={primaryForeground} />
            </View>
          </Pressable>
          <Pressable onPress={changePhoto} disabled={isBusy}>
            <Text className="text-sm font-semibold text-primary">
              {t('profileEdit.changePhoto')}
            </Text>
          </Pressable>

          <Card className="w-full gap-4">
            <Input
              label={t('profileEdit.fullName')}
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              icon={IdCard}
            />
            <Input
              label={t('profileEdit.phone')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              icon={Phone}
            />
          </Card>

          <View className="w-full gap-3 px-1">
            <Button label={t('profileEdit.save')} onPress={save} loading={isBusy} />
            {!!profile?.avatar_url && (
              <Button variant="outline" onPress={removePhoto} disabled={isBusy}>
                <Trash2 size={15} color={mutedColor} />
                <Text className="font-semibold text-foreground">
                  {t('profileEdit.removePhoto')}
                </Text>
              </Button>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
