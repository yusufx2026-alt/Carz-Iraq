import { zodResolver } from '@hookform/resolvers/zod';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { KeyRound, ShieldAlert } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useThemeColor } from '@/hooks/useThemeColor';
import { createResetPasswordSchema, type ResetPasswordInput } from '@/schemas/auth.schema';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';
import { toAppError } from '@/utils/errors';

type Status = 'exchanging' | 'ready' | 'invalid';

/**
 * Reached only via the deep link inside a "reset your password" email
 * (never linked to from in-app UI). authService.sendPasswordResetEmail()
 * points that link at Linking.createURL('reset-password')?code=... (PKCE);
 * this screen exchanges the code for a real session and then lets the user
 * set a new password. See authStore.isPasswordRecovery for how it stays on
 * this screen despite that exchange making it "authenticated".
 */
export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const url = Linking.useLinkingURL();
  const destructive = useThemeColor('destructive');
  const primary = useThemeColor('primary');
  const setPasswordRecovery = useAuthStore((state) => state.setPasswordRecovery);
  const [status, setStatus] = useState<Status>('exchanging');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const exchangedCodeRef = useRef<string | null>(null);
  const resetPasswordSchema = useMemo(() => createResetPasswordSchema(t), [t]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!url) return;

    const { queryParams } = Linking.parse(url);
    const code = queryParams?.code;
    const dedupeKey = typeof code === 'string' ? code : url;

    if (exchangedCodeRef.current === dedupeKey) return;
    exchangedCodeRef.current = dedupeKey;

    // Every setState below runs inside a .then()/.catch() callback, not
    // synchronously in the effect body, including setPasswordRecovery(true)
    // -- it still lands as a microtask well before exchangeCodeForSession's
    // network round trip, which is all the ordering guarantee it needs (see
    // the comment on authStore.isPasswordRecovery for *why* it must land
    // before that call's own session update reaches app/_layout.tsx).
    Promise.resolve()
      .then(() => {
        setPasswordRecovery(true);
        if (typeof code !== 'string') {
          throw new Error('Password reset link is missing its code parameter.');
        }
        return authService.exchangeCodeForSession(code);
      })
      .then(() => setStatus('ready'))
      .catch(() => {
        setPasswordRecovery(false);
        setStatus('invalid');
      });
  }, [url, setPasswordRecovery]);

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true);
    try {
      await authService.updatePassword(values.password);
      setPasswordRecovery(false);
      // The recovery session is single-purpose -- sign out so the user logs
      // back in normally with the new password rather than continuing on
      // under a session that started as a password-reset side effect.
      await authService.signOut();
      toast.success(t('auth.resetPassword.success'));
      router.replace('/(auth)/login');
    } catch (error) {
      toast.error(t('errors.title'), toAppError(error).message);
    } finally {
      setIsSubmitting(false);
    }
  });

  if (status === 'exchanging') {
    return (
      <Screen className="items-center justify-center">
        <LoadingState />
      </Screen>
    );
  }

  if (status === 'invalid') {
    return (
      <Screen className="items-center justify-center gap-4">
        <ShieldAlert size={48} color={destructive} />
        <View className="gap-1">
          <Text variant="title" className="text-center">
            {t('auth.resetPassword.title')}
          </Text>
          <Text variant="caption" className="text-center">
            {t('auth.resetPassword.invalidLink')}
          </Text>
        </View>
        <Button
          label={t('auth.resetPassword.requestNew')}
          onPress={() => router.replace('/(auth)/forgot-password')}
        />
      </Screen>
    );
  }

  return (
    <Screen className="justify-center gap-6">
      <View className="items-center gap-2">
        <KeyRound size={40} color={primary} />
        <View className="gap-1">
          <Text variant="title" className="text-center">
            {t('auth.resetPassword.title')}
          </Text>
          <Text variant="caption" className="text-center">
            {t('auth.resetPassword.subtitle')}
          </Text>
        </View>
      </View>

      <View className="gap-4">
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <Input
              label={t('auth.fields.password')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password?.message}
              secureTextEntry
              textContentType="newPassword"
            />
          )}
        />
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field }) => (
            <Input
              label={t('auth.fields.confirmPassword')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.confirmPassword?.message}
              secureTextEntry
              textContentType="newPassword"
            />
          )}
        />

        <Button
          label={t('auth.resetPassword.submit')}
          onPress={onSubmit}
          loading={isSubmitting}
          className="mt-2"
        />
      </View>
    </Screen>
  );
}
