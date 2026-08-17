import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { ListingStatusBadge } from '@/components/vehicles/listing-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import type { LanguageCode } from '@/constants/languages';
import { useVehicle } from '@/features/vehicles/useVehicle';
import { useVehicleActivity } from '@/features/vehicles/useVehicleActivity';
import { useVehicleModerationMutations } from '@/features/vehicles/useVehicleModerationMutations';
import { getPublicUrl } from '@/lib/storage';
import type { VehicleDetail } from '@/services/vehicles.service';
import { toast } from '@/stores/toastStore';
import { formatCurrency, formatNumber } from '@/utils/currency';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function OverviewSection({
  detail,
  onApprove,
  onReject,
  onSuspend,
  onRestore,
  onArchive,
  isMutating,
}: {
  detail: VehicleDetail;
  onApprove: () => void;
  onReject: () => void;
  onSuspend: () => void;
  onRestore: () => void;
  onArchive: () => void;
  isMutating: boolean;
}) {
  const { t } = useTranslation();
  const { car } = detail;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('vehicles.detail.overview')}
        </CardTitle>
        <div className="flex flex-wrap justify-end gap-2">
          {car.status === 'PENDING_REVIEW' && (
            <>
              <Button variant="outline" size="sm" onClick={onApprove} disabled={isMutating}>
                {t('vehicles.actions.approve')}
              </Button>
              <Button variant="outline" size="sm" onClick={onReject} disabled={isMutating}>
                {t('vehicles.actions.reject')}
              </Button>
            </>
          )}
          {(car.status === 'PUBLISHED' || car.status === 'RESERVED') && (
            <Button variant="outline" size="sm" onClick={onSuspend} disabled={isMutating}>
              {t('vehicles.actions.suspend')}
            </Button>
          )}
          {car.status === 'SUSPENDED' && (
            <Button variant="outline" size="sm" onClick={onRestore} disabled={isMutating}>
              {t('vehicles.actions.restore')}
            </Button>
          )}
          {(car.status === 'APPROVED' ||
            car.status === 'PUBLISHED' ||
            car.status === 'RESERVED' ||
            car.status === 'SOLD') && (
            <Button variant="outline" size="sm" onClick={onArchive} disabled={isMutating}>
              {t('vehicles.actions.archive')}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <ListingStatusBadge status={car.status} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t('vehicles.detail.title')} value={car.title} />
          <Field
            label={t('vehicles.detail.showroom')}
            value={detail.showroom?.name || t('vehicles.detail.notProvided')}
          />
          <Field
            label={t('vehicles.detail.dealer')}
            value={detail.dealer?.business_name || t('vehicles.detail.notProvided')}
          />
          <Field
            label={t('vehicles.detail.branch')}
            value={detail.branch?.name || t('vehicles.detail.noBranch')}
          />
          <Field
            label={t('vehicles.detail.createdAt')}
            value={new Date(car.created_at).toLocaleString()}
          />
          <Field label={t('vehicles.detail.views')} value={formatNumber(car.view_count)} />
        </div>
        {detail.dealer && (
          <div>
            <Link to={`/dealers/${detail.dealer.id}`}>
              <Button variant="outline" size="sm">
                {t('vehicles.detail.viewDealer')}
              </Button>
            </Link>
          </div>
        )}
        {car.rejection_reason && (car.status === 'REJECTED' || car.status === 'SUSPENDED') && (
          <Field
            label={
              car.status === 'REJECTED'
                ? t('vehicles.detail.rejectionReason')
                : t('vehicles.detail.suspensionReason')
            }
            value={car.rejection_reason}
          />
        )}
      </CardContent>
    </Card>
  );
}

function SpecsSection({ detail }: { detail: VehicleDetail }) {
  const { t } = useTranslation();
  const { car, variant, model } = detail;

  const fuelType = car.fuel_type ?? variant?.fuel_type ?? null;
  const transmission = car.transmission ?? variant?.transmission ?? null;
  const drivetrain = car.drivetrain ?? variant?.drivetrain ?? null;
  const bodyType = car.body_type ?? model?.body_type ?? null;

  const coreFields: Array<{ label: string; value: string }> = [
    { label: t('vehicles.detail.year'), value: String(car.year) },
    { label: t('vehicles.detail.mileage'), value: `${formatNumber(car.mileage_km)} km` },
    { label: t('vehicles.detail.condition'), value: t(`conditionTypes.${car.condition}`) },
  ];
  if (variant?.trim) coreFields.push({ label: t('vehicles.detail.trim'), value: variant.trim });
  if (bodyType)
    coreFields.push({ label: t('vehicles.detail.bodyType'), value: t(`bodyTypes.${bodyType}`) });
  if (fuelType)
    coreFields.push({ label: t('vehicles.detail.fuelType'), value: t(`fuelTypes.${fuelType}`) });
  if (transmission)
    coreFields.push({
      label: t('vehicles.detail.transmission'),
      value: t(`transmissionTypes.${transmission}`),
    });
  if (drivetrain)
    coreFields.push({
      label: t('vehicles.detail.drivetrain'),
      value: t(`drivetrainTypes.${drivetrain}`),
    });
  if (variant?.engine_capacity_l != null)
    coreFields.push({ label: t('vehicles.detail.engine'), value: `${variant.engine_capacity_l}L` });
  if (variant?.cylinders != null)
    coreFields.push({ label: t('vehicles.detail.cylinders'), value: String(variant.cylinders) });
  if (variant?.doors != null)
    coreFields.push({ label: t('vehicles.detail.doors'), value: String(variant.doors) });
  if (variant?.seats != null)
    coreFields.push({ label: t('vehicles.detail.seats'), value: String(variant.seats) });
  if (car.exterior_color)
    coreFields.push({ label: t('vehicles.detail.exteriorColor'), value: car.exterior_color });
  if (car.interior_color)
    coreFields.push({ label: t('vehicles.detail.interiorColor'), value: car.interior_color });
  if (car.vin) coreFields.push({ label: t('vehicles.detail.vin'), value: car.vin });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('vehicles.detail.specifications')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {coreFields.map((field) => (
            <Field key={field.label} label={field.label} value={field.value} />
          ))}
        </div>
        {car.description && (
          <p className="mt-4 whitespace-pre-wrap text-sm text-foreground">{car.description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function PricingSection({ car, language }: { car: VehicleDetail['car']; language: LanguageCode }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('vehicles.detail.pricing')}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field
          label={t('vehicles.detail.price')}
          value={formatCurrency(car.price_amount, car.price_currency, language)}
        />
        <Field
          label={t('vehicles.detail.negotiable')}
          value={car.is_price_negotiable ? t('common.yes') : t('common.no')}
        />
      </CardContent>
    </Card>
  );
}

function GallerySection({ detail }: { detail: VehicleDetail }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('vehicles.detail.gallery')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.images.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('vehicles.detail.noImages')}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {detail.images.map((image, index) => (
              <img
                key={image.id}
                src={getPublicUrl('car-images', image.storage_path)}
                alt={t('vehicles.detail.imageAlt', {
                  title: detail.car.title,
                  position: index + 1,
                })}
                className="aspect-video w-full rounded-md object-cover"
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActivitySection({ carId }: { carId: string }) {
  const { t } = useTranslation();
  const activityQuery = useVehicleActivity(carId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('vehicles.detail.reviewHistory')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={activityQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('vehicles.detail.noReviewHistory')}
        >
          {(entries) => (
            <ul className="flex flex-col divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span className="text-foreground">{entry.action}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(entry.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

export function VehicleDetailsPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const vehicleQuery = useVehicle(vehicleId);
  const { approve, reject, suspend, restore, archive } = useVehicleModerationMutations();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [reason, setReason] = useState('');

  const isMutating =
    approve.isPending ||
    reject.isPending ||
    suspend.isPending ||
    restore.isPending ||
    archive.isPending;

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/vehicles"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('vehicles.detail.backToVehicles')}
      </Link>

      <QueryBoundary query={vehicleQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">{detail.car.title}</h1>

            <OverviewSection
              detail={detail}
              isMutating={isMutating}
              onApprove={() =>
                approve.mutate(detail.car.id, {
                  onSuccess: () => toast.success(t('vehicles.approveSuccess')),
                  onError: () => toast.error(t('vehicles.mutationError')),
                })
              }
              onReject={() => setRejectOpen(true)}
              onSuspend={() => setSuspendOpen(true)}
              onRestore={() => setRestoreOpen(true)}
              onArchive={() => setArchiveOpen(true)}
            />

            <SpecsSection detail={detail} />
            <PricingSection car={detail.car} language={language} />
            <GallerySection detail={detail} />
            <ActivitySection carId={detail.car.id} />

            <ConfirmDialog
              open={rejectOpen}
              onClose={() => {
                setRejectOpen(false);
                setReason('');
              }}
              onConfirm={() =>
                reject.mutate(
                  { carId: detail.car.id, reason },
                  {
                    onSuccess: () => {
                      toast.success(t('vehicles.rejectSuccess'));
                      setRejectOpen(false);
                      setReason('');
                    },
                    onError: () => toast.error(t('vehicles.mutationError')),
                  },
                )
              }
              title={t('vehicles.reject.title', { title: detail.car.title })}
              description={t('vehicles.reject.description')}
              confirmLabel={t('vehicles.reject.confirm')}
              variant="destructive"
              loading={reject.isPending}
              reason={{
                value: reason,
                onChange: setReason,
                label: t('vehicles.reject.reasonLabel'),
                required: true,
              }}
            />

            <ConfirmDialog
              open={suspendOpen}
              onClose={() => {
                setSuspendOpen(false);
                setReason('');
              }}
              onConfirm={() =>
                suspend.mutate(
                  { carId: detail.car.id, reason },
                  {
                    onSuccess: () => {
                      toast.success(t('vehicles.suspendSuccess'));
                      setSuspendOpen(false);
                      setReason('');
                    },
                    onError: () => toast.error(t('vehicles.mutationError')),
                  },
                )
              }
              title={t('vehicles.suspend.title', { title: detail.car.title })}
              description={t('vehicles.suspend.description')}
              confirmLabel={t('vehicles.suspend.confirm')}
              variant="destructive"
              loading={suspend.isPending}
              reason={{
                value: reason,
                onChange: setReason,
                label: t('vehicles.suspend.reasonLabel'),
                required: true,
              }}
            />

            <ConfirmDialog
              open={restoreOpen}
              onClose={() => setRestoreOpen(false)}
              onConfirm={() =>
                restore.mutate(detail.car.id, {
                  onSuccess: () => {
                    toast.success(t('vehicles.restoreSuccess'));
                    setRestoreOpen(false);
                  },
                  onError: () => toast.error(t('vehicles.mutationError')),
                })
              }
              title={t('vehicles.restore.title', { title: detail.car.title })}
              description={t('vehicles.restore.description')}
              confirmLabel={t('vehicles.restore.confirm')}
              loading={restore.isPending}
            />

            <ConfirmDialog
              open={archiveOpen}
              onClose={() => setArchiveOpen(false)}
              onConfirm={() =>
                archive.mutate(detail.car.id, {
                  onSuccess: () => {
                    toast.success(t('vehicles.archiveSuccess'));
                    setArchiveOpen(false);
                  },
                  onError: () => toast.error(t('vehicles.mutationError')),
                })
              }
              title={t('vehicles.archive.title', { title: detail.car.title })}
              description={t('vehicles.archive.description')}
              confirmLabel={t('vehicles.archive.confirm')}
              variant="destructive"
              loading={archive.isPending}
            />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
