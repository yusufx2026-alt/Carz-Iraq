import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useLogin } from '@/features/auth/useLogin';
import { loginSchema, type LoginInput } from '@/schemas/auth.schema';
import { toAppError } from '@/utils/errors';

export default function LoginScreen() {
  const { t } = useTranslation();
  const login = useLogin();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  });

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="grow justify-center px-6 py-12"
      keyboardShouldPersistTaps="handled"
    >
      <Card className="rounded-3xl p-6">
        <View className="mb-6 gap-1">
          <Text variant="title">{t('auth.login.title')}</Text>
          <Text variant="caption">{t('auth.login.subtitle')}</Text>
        </View>

        <View className="gap-4">
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                icon={Mail}
                label={t('auth.fields.email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.email?.message}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <Input
                icon={Lock}
                label={t('auth.fields.password')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.password?.message}
                secureTextEntry
                autoComplete="password"
                textContentType="password"
              />
            )}
          />

          <Link href="/(auth)/forgot-password" className="self-end text-sm text-primary">
            {t('auth.login.forgotPassword')}
          </Link>

          <Button
            variant="gradient"
            label={t('auth.login.submit')}
            onPress={onSubmit}
            loading={login.isPending}
            className="mt-2"
          />
        </View>
      </Card>

      <View className="mt-6 flex-row justify-center gap-1">
        <Text variant="caption">{t('auth.login.noAccount')}</Text>
        <Link href="/(auth)/register" className="text-sm font-semibold text-primary">
          {t('auth.login.createAccount')}
        </Link>
      </View>

      <View className="mt-6 flex-row justify-center">
        <Link href="/(customer)/(tabs)" className="text-xs font-semibold text-muted-foreground">
          {t('auth.continueAsGuest')}
        </Link>
      </View>
    </ScrollView>
  );
}
