import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { useUpdatePassword } from '@/features/auth/useProfile';
import { toAppError } from '@/utils/errors';

export default function DealerSecurityScreen() {
  const { t } = useTranslation();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const updatePasswordMutation = useUpdatePassword();

  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const submit = () => {
    if (!newPassword || mismatch) return;
    updatePasswordMutation.mutate(newPassword, {
      onSuccess: () => {
        toast.success(t('security.updatedTitle'), t('security.updatedBody'));
        router.back();
      },
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('security.title') }} />
      <ScrollView contentContainerClassName="gap-4 pb-10 pt-2" keyboardShouldPersistTaps="handled">
        <Input
          label={t('security.newPassword')}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <Input
          label={t('security.confirmPassword')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          error={mismatch ? t('security.passwordMismatch') : undefined}
        />
        <Button
          label={t('security.submit')}
          onPress={submit}
          loading={updatePasswordMutation.isPending}
          disabled={!newPassword || mismatch}
        />
      </ScrollView>
    </Screen>
  );
}
