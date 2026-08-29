import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { createForgotPasswordSchema, type ForgotPasswordInput } from '@/schemas/auth.schema';
import * as authService from '@/services/auth.service';
import { toAppError } from '@/utils/errors';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const forgotPasswordSchema = useMemo(() => createForgotPasswordSchema(t), [t]);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true);
    try {
      await authService.sendPasswordResetEmail(values.email);
      setSent(true);
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <Screen edges={['top', 'bottom']} className="justify-center gap-6">
      <View className="gap-1">
        <Text variant="title">{t('auth.forgotPassword.title')}</Text>
        <Text variant="caption">{t('auth.forgotPassword.subtitle')}</Text>
      </View>

      {sent ? (
        <Text className="text-success">{t('auth.forgotPassword.sent')}</Text>
      ) : (
        <View className="gap-4">
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                label={t('auth.fields.email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.email?.message}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            )}
          />
          <Button
            label={t('auth.forgotPassword.submit')}
            onPress={onSubmit}
            loading={isSubmitting}
          />
        </View>
      )}

      <Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
