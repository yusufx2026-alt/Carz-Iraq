import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/ui/loading-state';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { usePlan } from '@/features/plans/usePlan';
import { usePlanMutations } from '@/features/plans/usePlanMutations';
import { planSchema, type PlanFormInput } from '@/schemas/plan.schema';
import type { PlanInput } from '@/services/plans.service';
import { toast } from '@/stores/toastStore';
import { AppError } from '@/utils/errors';

const DEFAULT_VALUES: PlanFormInput = {
  code: '',
  name: '',
  description: '',
  priceAmount: '',
  priceCurrency: 'USD',
  billingInterval: 'MONTHLY',
  maxActiveListings: '',
  maxBranches: '',
  maxStaff: '',
  isActive: true,
};

function toPlanInput(input: PlanFormInput): PlanInput {
  return {
    code: input.code,
    name: input.name,
    description: input.description?.trim() || null,
    priceAmount: Number(input.priceAmount),
    priceCurrency: input.priceCurrency,
    billingInterval: input.billingInterval,
    maxActiveListings:
      input.maxActiveListings.trim() === '' ? null : Number(input.maxActiveListings),
    maxBranches: input.maxBranches.trim() === '' ? null : Number(input.maxBranches),
    maxStaff: input.maxStaff.trim() === '' ? null : Number(input.maxStaff),
    isActive: input.isActive,
  };
}

export function PlanFormPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { planId } = useParams<{ planId: string }>();
  const isEditing = !!planId;

  const planQuery = usePlan(planId);
  const { create, update } = usePlanMutations();
  const isMutating = create.isPending || update.isPending;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<PlanFormInput>({
    resolver: zodResolver(planSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!planQuery.data) return;
    reset({
      code: planQuery.data.code,
      name: planQuery.data.name,
      description: planQuery.data.description ?? '',
      priceAmount: String(planQuery.data.price_amount),
      priceCurrency: planQuery.data.price_currency,
      billingInterval: planQuery.data.billing_interval,
      maxActiveListings: planQuery.data.max_active_listings?.toString() ?? '',
      maxBranches: planQuery.data.max_branches?.toString() ?? '',
      maxStaff: planQuery.data.max_staff?.toString() ?? '',
      isActive: planQuery.data.is_active,
    });
  }, [planQuery.data, reset]);

  function onSubmit(input: PlanFormInput) {
    const payload = toPlanInput(input);
    const mutation = isEditing
      ? update.mutateAsync({ planId: planId!, input: payload })
      : create.mutateAsync(payload);

    mutation
      .then(() => {
        toast.success(isEditing ? t('plans.form.updateSuccess') : t('plans.form.createSuccess'));
        navigate('/plans');
      })
      .catch(() => {
        // Surfaced inline below via create/update.isError -- no duplicate toast.
      });
  }

  if (isEditing && planQuery.isPending) {
    return <LoadingState message={t('common.loading')} />;
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link
        to="/plans"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('plans.form.backToPlans')}
      </Link>

      <div>
        <h1 className="text-xl font-semibold text-foreground">
          {isEditing ? t('plans.form.editTitle') : t('plans.form.createTitle')}
        </h1>
        <p className="text-sm text-muted-foreground">{t('plans.form.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('plans.form.detailsSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('plans.form.code')}
                required
                helperText={t('plans.form.codeHelp')}
                error={errors.code?.message}
                {...register('code')}
              />
              <Input
                label={t('plans.form.name')}
                required
                error={errors.name?.message}
                {...register('name')}
              />
            </div>
            <Textarea
              label={t('plans.form.description')}
              error={errors.description?.message}
              {...register('description')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('plans.form.pricingSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            <Input
              type="number"
              min={0}
              step="0.01"
              label={t('plans.form.price')}
              required
              error={errors.priceAmount?.message}
              {...register('priceAmount')}
            />
            <Select
              label={t('plans.form.currency')}
              options={[
                { value: 'USD', label: 'USD' },
                { value: 'IQD', label: 'IQD' },
              ]}
              {...register('priceCurrency')}
            />
            <Select
              label={t('plans.form.interval')}
              options={[
                { value: 'MONTHLY', label: t('billingIntervals.MONTHLY') },
                { value: 'YEARLY', label: t('billingIntervals.YEARLY') },
              ]}
              {...register('billingInterval')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('plans.form.limitsSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            <Input
              type="number"
              min={0}
              label={t('plans.form.maxActiveListings')}
              placeholder={t('plans.form.unlimitedPlaceholder')}
              helperText={t('plans.form.unlimitedHelp')}
              error={errors.maxActiveListings?.message}
              {...register('maxActiveListings')}
            />
            <Input
              type="number"
              min={0}
              label={t('plans.form.maxBranches')}
              placeholder={t('plans.form.unlimitedPlaceholder')}
              helperText={t('plans.form.unlimitedHelp')}
              error={errors.maxBranches?.message}
              {...register('maxBranches')}
            />
            <Input
              type="number"
              min={0}
              label={t('plans.form.maxStaff')}
              placeholder={t('plans.form.unlimitedPlaceholder')}
              helperText={t('plans.form.unlimitedHelp')}
              error={errors.maxStaff?.message}
              {...register('maxStaff')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {t('plans.form.isActive')}
              </span>
              <span className="text-xs text-muted-foreground">{t('plans.form.isActiveHelp')}</span>
            </div>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </CardContent>
        </Card>

        {(create.isError || update.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {(create.error ?? update.error) instanceof AppError
              ? (create.error ?? update.error)!.message
              : t('plans.form.error')}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={() => navigate('/plans')}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={isMutating}>
            {isEditing ? t('plans.form.submitUpdate') : t('plans.form.submitCreate')}
          </Button>
        </div>
      </form>
    </div>
  );
}
