import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight, Car, Lock, Mail, Store, User } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View, ActivityIndicator, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useRegister } from '@/features/auth/useRegister';
import { useThemeColor } from '@/hooks/useThemeColor';
import { createRegisterSchema, type RegisterInput } from '@/schemas/auth.schema';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ type?: string }>();
  const registerMutation = useRegister();
  const primary = useThemeColor('primary');
  const isRtl = useLocaleStore((state) => state.isRtl);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const registerSchema = useMemo(() => createRegisterSchema(t), [t]);
  const initialType = params.type === 'dealer' ? 'DEALER' : 'CUSTOMER';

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
      accountType: initialType,
    },
  });

  useEffect(() => {
    if (params.type === 'dealer') {
      setValue('accountType', 'DEALER');
    } else if (params.type === 'customer') {
      setValue('accountType', 'CUSTOMER');
    }
  }, [params.type, setValue]);
  // useWatch (not the destructured watch()) is the React Compiler-friendly
  // way to subscribe to a single field's value.
  const accountType = useWatch({ control, name: 'accountType' });

  const onSubmit = handleSubmit(
    (values) => {
      registerMutation.mutate(values, {
        onSuccess: (session) => {
          if (!session) {
            import('react-native').then(({ Alert }) => {
              Alert.alert(
                'Action Required',
                'You must disable "Confirm email" in your Supabase Dashboard (Authentication > Providers > Email).'
              );
            });
            return;
          }
          
          // Force a navigation back to the root router so it can pick up the role
          // and redirect them into the app (e.g. customer tabs or dealer app).
          router.replace('/');
        },
        onError: (error) => {
          import('react-native').then(({ Alert }) => {
            Alert.alert(t('errors.title'), toAppError(error).message);
          });
        },
      });
    },
    (validationErrors) => {
      import('react-native').then(({ Alert }) => {
        Alert.alert('Validation Failed', 'Please check your inputs (e.g. password must have upper, lower, number, and min 8 chars).');
      });
    }
  );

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
          <View className="h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Car size={38} color={primary} />
          </View>
          <View className="gap-1">
            <Text variant="title" className="text-center">
              {t('auth.register.title')}
            </Text>
            <Text variant="caption" className="text-center">
              {t('auth.register.subtitle')}
            </Text>
          </View>
        </View>

        <Card className="gap-5 rounded-[28px] border-0 p-6 shadow-sm">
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
                  <TabsTrigger
                    value="CUSTOMER"
                    icon={User}
                    label={t('auth.register.accountTypeCustomer')}
                  />
                  <TabsTrigger
                    value="DEALER"
                    icon={Store}
                    label={t('auth.register.accountTypeDealer')}
                  />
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

            <Pressable
              onPress={onSubmit}
              disabled={registerMutation.isPending}
              className="
                mt-3
                h-14
                w-full
                overflow-hidden
                rounded-2xl
                active:scale-[0.98]
              "
            >
              <LinearGradient
                colors={['#ef2029', '#f83d4d', '#ff647d']}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 0 }}
                className="h-full w-full"
              >
                <View className="relative h-full w-full flex-row items-center justify-center">
                  {registerMutation.isPending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text className="text-[17px] font-bold text-white">
                        {t('auth.register.submit')}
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
                        <ArrowIcon size={21} color="#FFFFFF" strokeWidth={2.5} />
                      </View>
                    </>
                  )}
                </View>
              </LinearGradient>
            </Pressable>
          </View>
        </Card>

        <View className="mt-6 flex-row justify-center gap-1.5">
          <Text variant="caption" className="text-white/80">{t('auth.register.hasAccount')}</Text>
          <Link href="/(auth)/login" className="text-sm font-semibold text-white">
            {t('auth.register.login')}
          </Link>
        </View>

        <View className="my-6 flex-row items-center gap-3">
          <Separator className="flex-1" />
          <Text variant="caption" className="uppercase tracking-wide">
            {t('common.or')}
          </Text>
          <Separator className="flex-1" />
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
