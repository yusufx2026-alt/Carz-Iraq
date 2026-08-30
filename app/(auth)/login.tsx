import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { ArrowLeft, ArrowRight, Car, Lock, Mail } from 'lucide-react-native';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useLogin } from '@/features/auth/useLogin';
import { useThemeColor } from '@/hooks/useThemeColor';
import { createLoginSchema, type LoginInput } from '@/schemas/auth.schema';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Pressable } from "react-native";

export default function LoginScreen() {
  const { t } = useTranslation();
  const login = useLogin();
  const primary = useThemeColor('primary');
  const isRtl = useLocaleStore((state) => state.isRtl);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const loginSchema = useMemo(() => createLoginSchema(t), [t]);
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
      // Force a navigation back to the root router so it can pick up the
      // role and redirect (same pattern as register.tsx's own onSuccess) --
      // there's no Stack.Protected guard in app/_layout.tsx to do this
      // automatically on its own once isAuthenticated flips.
      onSuccess: () => router.replace('/'),
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  });

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow justify-center px-6 py-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8 items-center gap-3">
          <View className="items-center justify-center">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-primary/10">
              <Car size={38} color={primary} />
            </View>
          </View>
          <View className="gap-1">
            <Text variant="title" className="text-center">
              {t('auth.login.title')}
            </Text>
            <Text variant="caption" className="text-center">
              {t('auth.login.subtitle')}
            </Text>
          </View>
        </View>

        <Card className="gap-5 rounded-[28px] border-0 p-6 shadow-sm">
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

            <Link href="/(auth)/forgot-password" className="self-end text-sm font-medium text-white">
              {t('auth.login.forgotPassword')}
            </Link>

            <Pressable
              onPress={onSubmit}
              disabled={login.isPending}
              className="
    h-14
    w-full
    overflow-hidden
    rounded-2xl
    active:scale-[0.98]
  "
            >
              <LinearGradient
                colors={["#ef2029", "#f83d4d", "#ff647d"]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 0 }}
                className="h-full w-full"
              >
                <View className="relative h-full w-full flex-row items-center justify-center">

                  {login.isPending ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />
                  ) : (
                    <>
                      <Text className="text-[17px] font-bold text-white">
                        تسجيل الدخول
                      </Text>

                      <View
                        className="
              absolute
              right-2
              h-10
              w-10
              items-center
              justify-center
              rounded-full
              bg-white/20
              border
              border-white/20
            "
                      >
                        <ArrowLeft
                          size={21}
                          color="#FFFFFF"
                          strokeWidth={2.5}
                        />
                      </View>
                    </>
                  )}

                </View>
              </LinearGradient>
            </Pressable>

          </View>
        </Card>

        <View className="mt-6 flex-row justify-center gap-1.5 text-white">
          <Text variant="caption" className="text-white/80">{t('auth.login.noAccount')}</Text>
          <Link href="/(auth)/register" className="text-sm font-semibold text-white">
            {t('auth.login.createAccount')}
          </Link>
        </View>

        <View className="my-6 flex-row items-center gap-3">
          <Separator className="flex-1 text-white" />
          <Text variant="caption" className="uppercase tracking-wide text-white">
            {t('common.or')}
          </Text>
          <Separator className="flex-1 text-white" />
        </View>

        <Button
          variant="outline"
          label={t('auth.continueAsGuest')}
          onPress={() => router.push('/(customer)/(tabs)')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
