import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useThemeColor } from '@/hooks/useThemeColor';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';
import { toAppError } from '@/utils/errors';

export default function VerifyEmailScreen() {
  const { t } = useTranslation();
  const email = useAuthStore((state) => state.session?.user.email) ?? '';
  const primary = useThemeColor('primary');
  const [isResending, setIsResending] = useState(false);

  const resend = async () => {
    setIsResending(true);
    try {
      await authService.resendVerificationEmail(email);
      toast.success(t('common.done'));
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Screen className="items-center justify-center gap-4">
      <MailCheck size={48} color={primary} />
      <View className="gap-1">
        <Text variant="title" className="text-center">
          {t('auth.verifyEmail.title')}
        </Text>
        <Text variant="caption" className="text-center">
          {t('auth.verifyEmail.subtitle', { email })}
        </Text>
      </View>
      <Button
        label={t('auth.verifyEmail.resend')}
        variant="outline"
        onPress={resend}
        loading={isResending}
      />
    </Screen>
  );
}
