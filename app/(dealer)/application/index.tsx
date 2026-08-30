import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { router, Stack } from 'expo-router';
import { Camera, CircleCheck, Clock, LogOut, XCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch, type Control, type FieldErrors } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { z } from 'zod';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import {
  WorkingHoursEditor,
  DEFAULT_WORKING_HOURS,
} from '@/components/showrooms/working-hours-editor';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { IRAQ_GOVERNORATES, SUPPORT_EMAIL } from '@/constants/app';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import {
  useMyDealerApplication,
  useResubmitShowroom,
  useSubmitDealerApplication,
} from '@/features/dealer/useDealerApplication';
import { useThemeColor } from '@/hooks/useThemeColor';
import { dealerRegistrationSchema, type DealerRegistrationInput } from '@/schemas/dealer.schema';
import {
  showroomBranchSchema,
  showroomSchema,
  type ShowroomInput,
} from '@/schemas/showroom.schema';
import type { WorkingHours } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

type WizardStep = 'dealerInfo' | 'showroom' | 'branch' | 'review';

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Registration → Dealer Profile → Verification/Approval → Approved Dealer →
 * Dealer Dashboard (§3). This one screen is everything between "just
 * registered as a DEALER" and "landed on the real tabs": the 3-step
 * application wizard (no `dealers` row yet), and the Pending/Rejected/
 * Suspended status views once one exists -- see (dealer)/_layout.tsx's own
 * comment for the exact gate this mirrors.
 */
export default function DealerApplicationScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const applicationQuery = useMyDealerApplication(userId);
  const submitMutation = useSubmitDealerApplication(userId);
  const resubmitMutation = useResubmitShowroom(userId);
  const logoutConfirm = useLogoutConfirm();
  const destructive = useThemeColor('destructive');
  const primary = useThemeColor('primary');

  const [step, setStep] = useState<WizardStep>('dealerInfo');
  const [resubmitMode, setResubmitMode] = useState(false);
  const [workingHours, setWorkingHours] = useState<WorkingHours>(DEFAULT_WORKING_HOURS);
  const [slugTouched, setSlugTouched] = useState(false);
  const [logoAsset, setLogoAsset] = useState<{ uri: string; mimeType?: string | null } | null>(null);
  const [coverAsset, setCoverAsset] = useState<{ uri: string; mimeType?: string | null } | null>(null);

  const dealerForm = useForm<DealerRegistrationInput>({
    resolver: zodResolver(dealerRegistrationSchema),
    defaultValues: { businessName: '' },
  });
  const showroomForm = useForm<ShowroomInput>({
    resolver: zodResolver(showroomSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      phone: '',
      whatsappNumber: '',
      email: '',
    },
  });
  // isPrimary is never exposed in this UI -- it's hardcoded true at submit
  // time (the showroom's first branch during onboarding is always primary)
  // -- omitted here so the resolver's z.default()'d field doesn't fight
  // react-hook-form's input/output generic split.
  const branchFieldsSchema = showroomBranchSchema.omit({ isPrimary: true });
  const branchForm = useForm<z.infer<typeof branchFieldsSchema>>({
    resolver: zodResolver(branchFieldsSchema),
    defaultValues: { name: '', addressLine: '', phone: '' },
  });
  const resubmitForm = useForm<ShowroomInput>({ resolver: zodResolver(showroomSchema) });

  const showroomName = useWatch({ control: showroomForm.control, name: 'name' });
  useEffect(() => {
    if (!slugTouched) showroomForm.setValue('slug', slugify(showroomName || ''));
  }, [showroomName, slugTouched, showroomForm]);

  const governorateOptions: SelectOption[] = IRAQ_GOVERNORATES.map((code) => ({
    label: t(`governorates.${code}`, code),
    value: code,
  }));

  if (applicationQuery.isPending) {
    return (
      <Screen edges={['top', 'bottom']}>
        <LoadingState />
      </Screen>
    );
  }
  if (applicationQuery.isError) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ErrorState
          error={applicationQuery.error}
          onRetry={() => void applicationQuery.refetch()}
        />
      </Screen>
    );
  }

  const { dealer, showroom } = applicationQuery.data;

  const logoutAction = (
    <>
      <Button variant="ghost" onPress={logoutConfirm.requestLogout}>
        <LogOut size={16} color={destructive} />
        <Text className="font-semibold text-foreground">{t('auth.logout')}</Text>
      </Button>
      <ConfirmationDialog
        visible={logoutConfirm.visible}
        onClose={logoutConfirm.cancelLogout}
        onConfirm={logoutConfirm.confirmLogout}
        title={t('auth.logout')}
        description={t('auth.logoutConfirm')}
        confirmLabel={t('auth.logout')}
        destructive
        loading={logoutConfirm.isLoggingOut}
      />
    </>
  );

  const contactSupport = () => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`);

  // Re-fetches this dealer's own row rather than waiting for the user to
  // force-quit and relaunch the app (index.tsx's own redirect only runs on
  // that kind of fresh mount) -- lets them find out the moment a super admin
  // has approved both the dealer and its showroom, and jump straight into
  // the dashboard instead of a stale "pending" screen. Mirrors index.tsx's
  // own __DEV__ bypass so this button behaves the same as relaunching the
  // app would during local testing.
  const checkApprovalStatus = async () => {
    const result = await applicationQuery.refetch();
    const latestDealer = result.data?.dealer;
    const latestShowroom = result.data?.showroom;
    const isFullyApproved =
      latestDealer &&
      latestShowroom &&
      (__DEV__ ||
        (latestDealer.verification_status === 'APPROVED' && latestShowroom.status === 'APPROVED'));
    if (isFullyApproved) {
      router.replace('/(dealer)/(tabs)/dashboard' as any);
    } else {
      toast.info(
        t('dealerApplication.pending.stillPendingTitle'),
        t('dealerApplication.pending.stillPendingBody'),
      );
    }
  };

  // ---------------------------------------------------------------------
  // Dealer-level SUSPENDED, or showroom-level SUSPENDED -- prevent_dealer_
  // verification_self_approval()/prevent_showroom_status_self_approval()
  // both make entering (or, for the dealer row, leaving) SUSPENDED
  // admin-only, so there is no dealer-doable path out of this state.
  // ---------------------------------------------------------------------
  if (dealer?.verification_status === 'SUSPENDED' || showroom?.status === 'SUSPENDED') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <XCircle size={56} color={destructive} />
          <Text variant="title" className="text-center">
            {t('dealerApplication.suspended.title')}
          </Text>
          <Text variant="body" className="text-center text-muted-foreground">
            {t('dealerApplication.suspended.body')}
          </Text>
          <View className="mt-4 w-full gap-3">
            <Button
              label={t('dealerApplication.actions.contactSupport')}
              onPress={contactSupport}
            />
            {logoutAction}
          </View>
        </View>
      </Screen>
    );
  }

  // Dealer-level REJECTED is admin-only to ever change -- no resubmit path.
  if (dealer?.verification_status === 'REJECTED') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <XCircle size={56} color={destructive} />
          <Text variant="title" className="text-center">
            {t('dealerApplication.rejected.dealerTitle')}
          </Text>
          <Text variant="body" className="text-center text-muted-foreground">
            {t('dealerApplication.rejected.dealerBody')}
          </Text>
          <View className="mt-4 w-full gap-3">
            <Button
              label={t('dealerApplication.actions.contactSupport')}
              onPress={contactSupport}
            />
            {logoutAction}
          </View>
        </View>
      </Screen>
    );
  }

  // Showroom-level REJECTED -- dealer-fixable: edit + resubmit.
  if (showroom?.status === 'REJECTED') {
    if (!resubmitMode) {
      return (
        <Screen edges={['top', 'bottom']}>
          <Stack.Screen options={{ headerShown: false }} />
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <XCircle size={56} color={destructive} />
            <Text variant="title" className="text-center">
              {t('dealerApplication.rejected.showroomTitle')}
            </Text>
            <Text variant="body" className="text-center text-muted-foreground">
              {t('dealerApplication.rejected.showroomBody')}
            </Text>
            <View className="mt-4 w-full gap-3">
              <Button
                label={t('dealerApplication.actions.editAndResubmit')}
                onPress={() => {
                  resubmitForm.reset({
                    name: showroom.name,
                    slug: showroom.slug,
                    description: showroom.description ?? '',
                    phone: showroom.phone ?? '',
                    whatsappNumber: showroom.whatsapp_number ?? '',
                    email: showroom.email ?? '',
                  });
                  setResubmitMode(true);
                }}
              />
              <Button
                variant="outline"
                label={t('dealerApplication.actions.contactSupport')}
                onPress={contactSupport}
              />
              {logoutAction}
            </View>
          </View>
        </Screen>
      );
    }

    const submitResubmit = resubmitForm.handleSubmit((values) => {
      resubmitMutation.mutate(
        { showroomId: showroom.id, updates: values },
        {
          onSuccess: () => {
            setResubmitMode(false);
            toast.success(
              t('dealerApplication.resubmit.successTitle'),
              t('dealerApplication.resubmit.successBody'),
            );
          },
          onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
        },
      );
    });

    return (
      <Screen edges={['bottom']}>
        <Stack.Screen
          options={{ headerShown: true, title: t('dealerApplication.resubmit.title') }}
        />
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
          <ShowroomFields
            control={resubmitForm.control}
            errors={resubmitForm.formState.errors}
            t={t}
          />
          <View className="mt-2 flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.cancel')}
              onPress={() => setResubmitMode(false)}
              className="flex-1"
            />
            <Button
              label={t('dealerApplication.resubmit.submit')}
              onPress={submitResubmit}
              loading={resubmitMutation.isPending}
              className="flex-1"
            />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  // Everything else short of full approval is "still under review" -- a
  // fresh PENDING_REVIEW submission, or the (defensive, shouldn't happen
  // once submission always ends in PENDING_REVIEW) case of a dealer that's
  // APPROVED while its showroom hasn't caught up yet.
  if (dealer && showroom) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Clock size={56} color={primary} />
          <Text variant="title" className="text-center">
            {t('dealerApplication.pending.title')}
          </Text>
          <Text variant="body" className="text-center text-muted-foreground">
            {t('dealerApplication.pending.body')}
          </Text>
          <Card className="mt-2 w-full">
            <CardContent className="flex-row items-center justify-between">
              <Text variant="label">{t('dealerApplication.pending.status')}</Text>
              <Text className="text-primary">{t('dealerApplication.pending.statusValue')}</Text>
            </CardContent>
          </Card>
          <View className="mt-4 w-full gap-3">
            <Button
              label={t('dealerApplication.actions.checkStatus')}
              onPress={checkApprovalStatus}
              loading={applicationQuery.isRefetching}
            />
            <Button
              variant="outline"
              label={t('dealerApplication.actions.contactSupport')}
              onPress={contactSupport}
            />
            {logoutAction}
          </View>
        </View>
      </Screen>
    );
  }

  // ---------------------------------------------------------------------
  // No `dealers` row at all yet -- the application wizard.
  // ---------------------------------------------------------------------
  const goToShowroom = dealerForm.handleSubmit(() => setStep('showroom'));
  const goToBranch = showroomForm.handleSubmit(() => setStep('branch'));
  const goToReview = branchForm.handleSubmit(() => setStep('review'));

  const pickImage = async (onPick: (asset: { uri: string; mimeType?: string | null }) => void) => {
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
    onPick({ uri: asset.uri, mimeType: asset.mimeType });
  };

  const submitApplication = () => {
    if (!userId) return;
    submitMutation.mutate(
      {
        dealer: dealerForm.getValues(),
        showroom: {
          ...showroomForm.getValues(),
          logo: logoAsset || undefined,
          cover: coverAsset || undefined,
        },
        branch: { ...branchForm.getValues(), workingHours },
      },
      {
        onSuccess: () => {
          toast.success(
            t('dealerApplication.submit.successTitle'),
            t('dealerApplication.submit.successBody'),
          );
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const steps: WizardStep[] = ['dealerInfo', 'showroom', 'branch', 'review'];
  const stepIndex = steps.indexOf(step);

  return (
    <Screen edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerApplication.wizard.title') }} />
      <View className="flex-row gap-1.5 px-4 pt-3">
        {steps.map((s, index) => (
          <View
            key={s}
            className={`h-1 flex-1 rounded-full ${index <= stepIndex ? 'bg-primary' : 'bg-muted'}`}
          />
        ))}
      </View>

      {step === 'dealerInfo' && (
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerApplication.steps.dealerInfo')}</Text>
          <Text variant="caption">{t('dealerApplication.dealerInfo.subtitle')}</Text>
          <Controller
            control={dealerForm.control}
            name="businessName"
            render={({ field }) => (
              <Input
                label={t('dealerApplication.fields.businessName')}
                value={field.value}
                onChangeText={field.onChange}
                error={dealerForm.formState.errors.businessName?.message}
              />
            )}
          />

          <Button label={t('common.next')} onPress={goToShowroom} className="mt-2" />
        </ScrollView>
      )}

      {step === 'showroom' && (
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerApplication.steps.showroom')}</Text>
          <Text variant="caption">{t('dealerApplication.showroom.subtitle')}</Text>

          <View className="items-center gap-3 py-2">
            <Pressable
              onPress={() => void pickImage(setLogoAsset)}
              accessibilityRole="button"
              accessibilityLabel={t('dealerShowroom.changeLogo')}
            >
              <Avatar
                uri={logoAsset?.uri || null}
                name={showroomForm.getValues('name') || 'S'}
                size={88}
              />
              <View className="absolute bottom-0 right-0 rounded-full bg-primary p-1.5">
                <Camera size={14} color="white" />
              </View>
            </Pressable>
            <Button
              variant="outline"
              size="sm"
              label={t('dealerShowroom.changeCover')}
              onPress={() => void pickImage(setCoverAsset)}
            />
          </View>

          <ShowroomFields
            control={showroomForm.control}
            errors={showroomForm.formState.errors}
            t={t}
            onSlugChange={() => setSlugTouched(true)}
          />
          <View className="mt-2 flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('dealerInfo')}
              className="flex-1"
            />
            <Button label={t('common.next')} onPress={goToBranch} className="flex-1" />
          </View>
        </ScrollView>
      )}

      {step === 'branch' && (
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
          <Text variant="heading">{t('dealerApplication.steps.branch')}</Text>
          <Text variant="caption">{t('dealerApplication.branch.subtitle')}</Text>
          <Controller
            control={branchForm.control}
            name="name"
            render={({ field }) => (
              <Input
                label={t('dealerApplication.fields.branchName')}
                value={field.value}
                onChangeText={field.onChange}
                error={branchForm.formState.errors.name?.message}
              />
            )}
          />
          <Controller
            control={branchForm.control}
            name="governorate"
            render={({ field }) => (
              <Select
                label={t('dealerApplication.fields.governorate')}
                options={governorateOptions}
                value={field.value}
                onChange={field.onChange}
                error={branchForm.formState.errors.governorate?.message}
              />
            )}
          />
          <Controller
            control={branchForm.control}
            name="addressLine"
            render={({ field }) => (
              <Input
                label={t('dealerApplication.fields.address')}
                value={field.value}
                onChangeText={field.onChange}
                error={branchForm.formState.errors.addressLine?.message}
              />
            )}
          />
          <Controller
            control={branchForm.control}
            name="phone"
            render={({ field }) => (
              <Input
                label={t('dealerApplication.fields.branchPhone')}
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="phone-pad"
              />
            )}
          />
          <Text variant="label" className="mt-2">
            {t('dealerApplication.fields.workingHours')}
          </Text>
          <WorkingHoursEditor value={workingHours} onChange={setWorkingHours} />
          <View className="mt-2 flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('showroom')}
              className="flex-1"
            />
            <Button
              label={t('dealerApplication.wizard.review')}
              onPress={goToReview}
              className="flex-1"
            />
          </View>
        </ScrollView>
      )}

      {step === 'review' && (
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10">
          <Text variant="heading">{t('dealerApplication.review.title')}</Text>

          <Card>
            <CardContent className="gap-1">
              <Text variant="label">{t('dealerApplication.steps.dealerInfo')}</Text>
              <Text variant="heading">{dealerForm.getValues('businessName')}</Text>
              {dealerForm.getValues('businessRegistrationNumber') ? (
                <Text variant="caption">{dealerForm.getValues('businessRegistrationNumber')}</Text>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="gap-1">
              <Text variant="label">{t('dealerApplication.steps.showroom')}</Text>
              <Text variant="heading">{showroomForm.getValues('name')}</Text>
              {showroomForm.getValues('description') ? (
                <Text variant="caption">{showroomForm.getValues('description')}</Text>
              ) : null}
              {showroomForm.getValues('phone') ? (
                <Text variant="caption">{showroomForm.getValues('phone')}</Text>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="gap-1">
              <Text variant="label">{t('dealerApplication.steps.branch')}</Text>
              <Text variant="heading">{branchForm.getValues('name')}</Text>
              <Text variant="caption">
                {t(
                  `governorates.${branchForm.getValues('governorate')}`,
                  branchForm.getValues('governorate'),
                )}
                {', '}
                {branchForm.getValues('addressLine')}
              </Text>
            </CardContent>
          </Card>

          <Text variant="caption" className="text-center text-muted-foreground">
            {t('dealerApplication.review.disclaimer')}
          </Text>

          <View className="mt-2 flex-row gap-3">
            <Button
              variant="outline"
              label={t('common.back')}
              onPress={() => setStep('branch')}
              className="flex-1"
            />
            <Button
              onPress={submitApplication}
              loading={submitMutation.isPending}
              className="flex-1"
            >
              <CircleCheck size={16} color="white" />
              <Text className="font-semibold text-primary-foreground">
                {t('dealerApplication.wizard.submit')}
              </Text>
            </Button>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

interface ShowroomFieldsProps {
  control: Control<ShowroomInput>;
  errors: FieldErrors<ShowroomInput>;
  t: any;
  onSlugChange?: () => void;
}

function ShowroomFields({ control, errors, t, onSlugChange }: ShowroomFieldsProps) {
  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.showroomName')}
            value={field.value}
            onChangeText={field.onChange}
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="slug"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.slug')}
            value={field.value}
            onChangeText={(text) => {
              onSlugChange?.();
              field.onChange(text.toLowerCase());
            }}
            autoCapitalize="none"
            error={errors.slug?.message}
            helperText={t('dealerApplication.fields.slugHelper')}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <TextArea
            label={t('dealerApplication.fields.description')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            maxLength={2000}
          />
        )}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <Input
            label={t('dealerApplication.fields.showroomPhone')}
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
            label={t('dealerApplication.fields.whatsapp')}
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
            label={t('dealerApplication.fields.showroomEmail')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email?.message}
          />
        )}
      />
    </>
  );
}
