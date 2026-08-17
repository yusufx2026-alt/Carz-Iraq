import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCreateSystemNotification } from '@/features/notifications/useCreateSystemNotification';
import {
  systemNotificationSchema,
  type SystemNotificationFormInput,
} from '@/schemas/systemNotification.schema';
import { toast } from '@/stores/toastStore';
import type { NotificationAudienceEnum, NotificationPriorityEnum } from '@/types/database.types';
import { AppError } from '@/utils/errors';

const PRIORITIES: NotificationPriorityEnum[] = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'];
const AUDIENCES: NotificationAudienceEnum[] = [
  'ALL_USERS',
  'CUSTOMERS',
  'DEALERS',
  'SPECIFIC_USER',
  'SPECIFIC_DEALER',
];

export function CreateSystemNotificationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const createSystemNotification = useCreateSystemNotification();

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<SystemNotificationFormInput>({
    resolver: zodResolver(systemNotificationSchema),
    defaultValues: { priority: 'NORMAL', audience: 'ALL_USERS', sendNow: true },
  });

  const audience = watch('audience');
  const sendNow = watch('sendNow');

  function onSubmit(input: SystemNotificationFormInput) {
    createSystemNotification.mutate(
      {
        titleEn: input.titleEn,
        titleAr: input.titleAr,
        messageEn: input.messageEn,
        messageAr: input.messageAr,
        priority: input.priority,
        audience: input.audience,
        targetProfileId: input.audience === 'SPECIFIC_USER' ? input.targetProfileId : null,
        targetDealerId: input.audience === 'SPECIFIC_DEALER' ? input.targetDealerId : null,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt).toISOString() : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt).toISOString() : null,
        sendNow: input.sendNow,
      },
      {
        onSuccess: () => {
          toast.success(
            input.sendNow
              ? t('notifications.create.sentSuccess')
              : t('notifications.create.scheduledSuccess'),
          );
          navigate('/notifications');
        },
      },
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link
        to="/notifications"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('notifications.detail.backToNotifications')}
      </Link>

      <div>
        <h1 className="text-xl font-semibold text-foreground">{t('notifications.create.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('notifications.create.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('notifications.create.contentSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Input
              label={t('notifications.create.titleEn')}
              required
              error={errors.titleEn?.message}
              {...register('titleEn')}
            />
            <Input
              dir="rtl"
              label={t('notifications.create.titleAr')}
              required
              error={errors.titleAr?.message}
              {...register('titleAr')}
            />
            <Textarea
              label={t('notifications.create.messageEn')}
              required
              error={errors.messageEn?.message}
              {...register('messageEn')}
            />
            <Textarea
              dir="rtl"
              label={t('notifications.create.messageAr')}
              required
              error={errors.messageAr?.message}
              {...register('messageAr')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('notifications.create.targetingSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select
                    label={t('notifications.create.priority')}
                    options={PRIORITIES.map((value) => ({
                      value,
                      label: t(`notificationPriorities.${value}`),
                    }))}
                    {...field}
                  />
                )}
              />
              <Controller
                control={control}
                name="audience"
                render={({ field }) => (
                  <Select
                    label={t('notifications.create.audience')}
                    options={AUDIENCES.map((value) => ({
                      value,
                      label: t(`notificationAudiences.${value}`),
                    }))}
                    {...field}
                  />
                )}
              />
            </div>

            {audience === 'SPECIFIC_USER' && (
              <Input
                label={t('notifications.create.targetProfileId')}
                helperText={t('notifications.create.targetProfileIdHelp')}
                error={errors.targetProfileId?.message}
                {...register('targetProfileId')}
              />
            )}
            {audience === 'SPECIFIC_DEALER' && (
              <Input
                label={t('notifications.create.targetDealerId')}
                helperText={t('notifications.create.targetDealerIdHelp')}
                error={errors.targetDealerId?.message}
                {...register('targetDealerId')}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('notifications.create.scheduleSection')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...register('sendNow')}
              />
              {t('notifications.create.sendNow')}
            </label>
            {!sendNow && (
              <Input
                type="datetime-local"
                label={t('notifications.create.scheduledAt')}
                required
                error={errors.scheduledAt?.message}
                helperText={t('notifications.create.scheduledAtHelp')}
                {...register('scheduledAt')}
              />
            )}
            <Input
              type="datetime-local"
              label={t('notifications.create.expiresAt')}
              error={errors.expiresAt?.message}
              {...register('expiresAt')}
            />
          </CardContent>
        </Card>

        {createSystemNotification.isError && (
          <p role="alert" className="text-sm text-destructive">
            {createSystemNotification.error instanceof AppError
              ? createSystemNotification.error.message
              : t('notifications.create.error')}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={() => navigate('/notifications')}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={createSystemNotification.isPending}>
            {sendNow
              ? t('notifications.create.submitSend')
              : t('notifications.create.submitSchedule')}
          </Button>
        </div>
      </form>
    </div>
  );
}
