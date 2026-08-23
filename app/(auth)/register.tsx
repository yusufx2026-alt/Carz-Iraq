import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { Lock, Mail, User } from 'lucide-react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useRegister } from '@/features/auth/useRegister';
import { registerSchema, type RegisterInput } from '@/schemas/auth.schema';
import { toAppError } from '@/utils/errors';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const registerMutation = useRegister();
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      accountType: 'CUSTOMER',
    },
  });
  // useWatch (not the destructured watch()) is the React Compiler-friendly
  // way to subscribe to a single field's value.
  const accountType = useWatch({ control, name: 'accountType' });

  const onSubmit = handleSubmit((values) => {
    registerMutation.mutate(values, {
      onSuccess: (session) => {
        if (!session) {
          router.replace('/(auth)/verify-email');
        }
        // If a session came back immediately (email confirmation disabled
        // on the project), the root layout's auth listener picks it up and
        // app/index.tsx handles the role-based redirect on its own.
      },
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
          <Text variant="title">{t('auth.register.title')}</Text>
          <Text variant="caption">{t('auth.register.subtitle')}</Text>
        </View>

        <View className="gap-4">
          <View className="gap-1.5">
            <Text variant="label">{t('auth.register.accountType')}</Text>
            <Tabs
              defaultValue="CUSTOMER"
              value={accountType}
              onValueChange={(value) =>
                setValue('accountType', value as RegisterInput['accountType'])
              }
            >
              <TabsList>
                <TabsTrigger value="CUSTOMER" label={t('auth.register.accountTypeCustomer')} />
                <TabsTrigger value="DEALER" label={t('auth.register.accountTypeDealer')} />
              </TabsList>
            </Tabs>
          </View>

          <Controller
            control={control}
            name="fullName"
            render={({ field }) => (
              <Input
                icon={User}
                label={t('auth.fields.fullName')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.fullName?.message}
                autoComplete="name"
                textContentType="name"
              />
            )}
          />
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
                textContentType="newPassword"
              />
            )}
          />
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <Input
                icon={Lock}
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
            variant="gradient"
            label={t('auth.register.submit')}
            onPress={onSubmit}
            loading={registerMutation.isPending}
            className="mt-2"
          />
        </View>
      </Card>

      <View className="mt-6 flex-row justify-center gap-1">
        <Text variant="caption">{t('auth.register.hasAccount')}</Text>
        <Link href="/(auth)/login" className="text-sm font-semibold text-primary">
          {t('auth.register.login')}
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
