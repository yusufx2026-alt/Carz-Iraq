import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import type { z } from 'zod';

import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import {
  useShowroomsByIds,
  useUpdateShowroom,
  useUploadShowroomCover,
  useUploadShowroomLogo,
} from '@/features/showrooms/useShowrooms';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { showroomSchema } from '@/schemas/showroom.schema';
import type { Showroom } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

/** slug is omitted -- editable at creation, immutable afterward (changing a live showroom's slug would break any bookmarked/shared link), matching real-world platform convention. */
const editShowroomSchema = showroomSchema.omit({ slug: true });
type EditShowroomInput = z.infer<typeof editShowroomSchema>;

export default function EditShowroomScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const showroomsQuery = useShowroomsByIds(activeShowroomId ? [activeShowroomId] : []);
  const showroom = showroomsQuery.data?.[0];

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerShowroom.editProfile') }} />
      {!showroom ? <LoadingState /> : <EditShowroomForm showroom={showroom} />}
    </Screen>
  );
}

function EditShowroomForm({ showroom }: { showroom: Showroom }) {
  const { t } = useTranslation();
  const primaryForeground = useThemeColor('primaryForeground');
  const updateMutation = useUpdateShowroom(showroom.id);
  const uploadLogoMutation = useUploadShowroomLogo(showroom.id);
  const uploadCoverMutation = useUploadShowroomCover(showroom.id);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditShowroomInput>({
    resolver: zodResolver(editShowroomSchema),
    defaultValues: {
      name: showroom.name,
      description: showroom.description ?? '',
      phone: showroom.phone ?? '',
      whatsappNumber: showroom.whatsapp_number ?? '',
      email: showroom.email ?? '',
    },
  });

  const pickImage = async (upload: (asset: { uri: string; mimeType?: string | null }) => void) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.error(t('common.photoPermissionTitle'), t('common.photoPermissionBody'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    upload({ uri: asset.uri, mimeType: asset.mimeType });
  };

  const submit = handleSubmit((values) => {
    updateMutation.mutate(
      {
        name: values.name,
        description: values.description || null,
        phone: values.phone || null,
        whatsappNumber: values.whatsappNumber || null,
        email: values.email || null,
      },
      {
        onSuccess: () => {
          toast.success(t('dealerShowroom.savedTitle'), t('dealerShowroom.savedBody'));
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  });

  return (
    <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
      <View className="items-center gap-3">
        <Pressable
          onPress={() => void pickImage((asset) => uploadLogoMutation.mutate(asset))}
          accessibilityRole="button"
          accessibilityLabel={t('dealerShowroom.changeLogo')}
        >
          <Avatar
            uri={showroom.logo_url ? getPublicUrl('showroom-images', showroom.logo_url) : null}
            name={showroom.name}
            size={88}
          />
          <View className="absolute bottom-0 right-0 rounded-full bg-primary p-1.5">
            <Camera size={14} color={primaryForeground} />
          </View>
        </Pressable>
        <Button
          variant="outline"
          size="sm"
          label={t('dealerShowroom.changeCover')}
          onPress={() => void pickImage((asset) => uploadCoverMutation.mutate(asset))}
          loading={uploadCoverMutation.isPending}
        />
      </View>

      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input
            label={t('dealerShowroom.name')}
            value={field.value}
            onChangeText={field.onChange}
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <TextArea
            label={t('dealerShowroom.description')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            maxLength={2000}
            rows={5}
          />
        )}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <Input
            label={t('dealerShowroom.phone')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            keyboardType="phone-pad"
          />
        )}
      />
      <Controller
        control={control}
        name="whatsappNumber"
        render={({ field }) => (
          <Input
            label={t('dealerShowroom.whatsapp')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            keyboardType="phone-pad"
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <Input
            label={t('dealerShowroom.email')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email?.message}
          />
        )}
      />

      <Button
        label={t('common.save')}
        onPress={() => void submit()}
        loading={updateMutation.isPending}
        className="mt-2"
      />
      {(uploadLogoMutation.isError || uploadCoverMutation.isError) && (
        <Text variant="caption" className="text-destructive">
          {toAppError(uploadLogoMutation.error ?? uploadCoverMutation.error).message}
        </Text>
      )}
    </ScrollView>
  );
}
