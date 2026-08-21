import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

  const pickAvatar = async () => {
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

  const save = () => {
    if (!userId) return;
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

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('profileEdit.title') }} />
      <ScrollView contentContainerClassName="items-center gap-6 pb-10 pt-4">
        <Pressable
          onPress={pickAvatar}
          accessibilityRole="button"
          accessibilityLabel={t('profileEdit.changePhoto')}
        >
          <Avatar uri={getAvatarUrl(profile?.avatar_url)} name={profile?.full_name} size={88} />
          <View
            className="absolute rounded-full bg-primary p-1.5"
            style={{ bottom: 0, insetInlineEnd: 0 }}
          >
            <Camera size={14} color={primaryForeground} />
          </View>
        </Pressable>

        <View className="w-full gap-4 px-4">
          <Input
            label={t('profileEdit.fullName')}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />
          <Input
            label={t('profileEdit.phone')}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Button
            label={t('profileEdit.save')}
            onPress={save}
            loading={updateProfileMutation.isPending}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
