import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { CarRequestStatusBadge } from '@/components/car-requests/car-request-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { IraqGovernorate } from '@/constants/governorates';
import { useCarRequest } from '@/features/carRequests/useCarRequest';
import type { CarRequestDetail } from '@/services/carRequests.service';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function formatRange(min: number | null, max: number | null, suffix = ''): string {
  if (min == null && max == null) return '—';
  if (min != null && max != null) return `${min.toLocaleString()}–${max.toLocaleString()}${suffix}`;
  if (min != null) return `≥ ${min.toLocaleString()}${suffix}`;
  return `≤ ${max!.toLocaleString()}${suffix}`;
}

function OverviewSection({ detail }: { detail: CarRequestDetail }) {
  const { t } = useTranslation();
  const { request } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('carRequests.detail.overview')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <CarRequestStatusBadge status={request.status} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field
            label={t('carRequests.detail.vehicle')}
            value={[detail.brandName, detail.modelName].filter(Boolean).join(' ') || '—'}
          />
          <Field
            label={t('carRequests.detail.responseCount')}
            value={String(request.response_count)}
          />
          <Field
            label={t('carRequests.detail.created')}
            value={new Date(request.created_at).toLocaleString()}
          />
          <Field
            label={t('carRequests.detail.expires')}
            value={new Date(request.expires_at).toLocaleString()}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function CustomerSection({ detail }: { detail: CarRequestDetail }) {
  const { t } = useTranslation();
  const { customer } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('carRequests.detail.customer')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={t('carRequests.detail.customerName')}
            value={customer?.full_name || t('reports.detail.notProvided')}
          />
          <Field
            label={t('carRequests.detail.customerEmail')}
            value={customer?.email || t('reports.detail.notProvided')}
          />
        </div>
        {customer && (
          <Link to={`/users/${customer.id}`}>
            <Button variant="outline" size="sm">
              {t('carRequests.detail.viewCustomer')}
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

function RequirementsSection({ detail }: { detail: CarRequestDetail }) {
  const { t } = useTranslation();
  const { request } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('carRequests.detail.requirements')}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field
          label={t('carRequests.detail.yearRange')}
          value={formatRange(request.min_year, request.max_year)}
        />
        <Field
          label={t('carRequests.detail.priceRange')}
          value={formatRange(request.min_price, request.max_price, ` ${request.currency}`)}
        />
        <Field
          label={t('carRequests.detail.mileageRange')}
          value={formatRange(request.min_mileage, request.max_mileage)}
        />
        <Field
          label={t('carRequests.detail.condition')}
          value={request.condition ? t(`conditionTypes.${request.condition}`) : '—'}
        />
        <Field
          label={t('carRequests.detail.bodyType')}
          value={request.body_type ? t(`bodyTypes.${request.body_type}`) : '—'}
        />
        <Field
          label={t('carRequests.detail.fuelType')}
          value={request.fuel_type ? t(`fuelTypes.${request.fuel_type}`) : '—'}
        />
        <Field
          label={t('carRequests.detail.transmission')}
          value={request.transmission ? t(`transmissionTypes.${request.transmission}`) : '—'}
        />
        <Field label={t('carRequests.detail.color')} value={request.exterior_color || '—'} />
        <Field
          label={t('carRequests.detail.governorate')}
          value={
            request.governorate
              ? t(`governorates.${request.governorate as IraqGovernorate}`)
              : t('carRequests.table.nationwide')
          }
        />
        {request.description && (
          <div className="col-span-full">
            <Field label={t('carRequests.detail.description')} value={request.description} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MatchesSection({ detail }: { detail: CarRequestDetail }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('carRequests.detail.matchedShowrooms', { count: detail.matches.length })}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.matches.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('carRequests.detail.noMatches')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {detail.matches.map((match) => (
              <li key={match.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-foreground">
                  {match.showroomName || t('carRequests.detail.unknownShowroom')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(match.matchedAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ResponsesSection({ detail }: { detail: CarRequestDetail }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('carRequests.detail.dealerResponses', { count: detail.responses.length })}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.responses.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('carRequests.detail.noResponses')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {detail.responses.map((response) => (
              <li key={response.id} className="flex flex-col gap-2 py-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground">
                      {response.dealerName || '—'} — {response.showroomName || '—'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t(`carRequestResponseStatuses.${response.status}`)} ·{' '}
                      {new Date(response.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <Link to={`/vehicles/${response.vehicleId}`}>
                    <Button variant="outline" size="sm">
                      {response.vehicleTitle || t('carRequests.detail.viewVehicle')}
                    </Button>
                  </Link>
                </div>
                {response.message && <p className="text-foreground">{response.message}</p>}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CarRequestDetailsPage() {
  const { t } = useTranslation();
  const { requestId } = useParams<{ requestId: string }>();
  const requestQuery = useCarRequest(requestId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/car-requests"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('carRequests.detail.backToRequests')}
      </Link>

      <QueryBoundary query={requestQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">
              {[detail.brandName, detail.modelName].filter(Boolean).join(' ') ||
                t('carRequests.detail.title')}
            </h1>

            <OverviewSection detail={detail} />
            <CustomerSection detail={detail} />
            <RequirementsSection detail={detail} />
            <MatchesSection detail={detail} />
            <ResponsesSection detail={detail} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
