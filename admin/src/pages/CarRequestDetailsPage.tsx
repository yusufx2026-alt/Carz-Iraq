import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { LanguageCode } from '@/constants/languages';
import { useCarRequest } from '@/features/car-requests/useCarRequest';
import type { CarRequestDetail, CarRequestResponse } from '@/services/car-requests.service';
import { formatCurrency, formatNumber } from '@/utils/currency';

const STATUS_STYLES: Record<CarRequestDetail['status'], string> = {
  OPEN: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
  MATCHING:
    'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
  RESPONSES_AVAILABLE:
    'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
  CLOSED: 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700',
  EXPIRED: 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700',
  CANCELLED: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
};

const RESPONSE_STATUS_STYLES: Record<CarRequestResponse['status'], string> = {
  SENT: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
  VIEWED:
    'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
  ACCEPTED:
    'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
  DECLINED: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
  WITHDRAWN: 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700',
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

export function CarRequestDetailsPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const language = i18n.language as LanguageCode;
  const requestQuery = useCarRequest(id);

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
        {(detail) => {
          const currency = detail.currency as Parameters<typeof formatCurrency>[1];
          return (
            <>
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-lg font-semibold text-foreground">
                  {detail.brand_name || '—'} {detail.model_name || ''}
                </h1>
                <span
                  className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[detail.status]}`}
                >
                  {t(`carRequestStatuses.${detail.status}`)}
                </span>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    {t('carRequests.detail.overview')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field label={t('carRequests.detail.customer')} value={detail.customer_name || '—'} />
                  <Field
                    label={t('carRequests.detail.yearRange')}
                    value={
                      detail.min_year || detail.max_year
                        ? `${detail.min_year ?? ''}${detail.min_year || detail.max_year ? '–' : ''}${detail.max_year ?? ''}`
                        : t('common.all')
                    }
                  />
                  <Field
                    label={t('carRequests.detail.budget')}
                    value={
                      detail.min_price == null && detail.max_price == null
                        ? t('common.all')
                        : detail.min_price != null && detail.max_price != null
                          ? `${formatCurrency(detail.min_price, currency, language)} – ${formatCurrency(detail.max_price, currency, language)}`
                          : formatCurrency(detail.min_price ?? detail.max_price!, currency, language)
                    }
                  />
                  <Field
                    label={t('carRequests.detail.location')}
                    value={detail.governorate ? t(`governorates.${detail.governorate}`, detail.governorate) : t('common.all')}
                  />
                  <Field label={t('carRequests.detail.condition')} value={detail.condition ?? '—'} />
                  <Field label={t('carRequests.detail.bodyType')} value={detail.body_type ?? '—'} />
                  <Field label={t('carRequests.detail.fuelType')} value={detail.fuel_type ?? '—'} />
                  <Field label={t('carRequests.detail.transmission')} value={detail.transmission ?? '—'} />
                  <Field label={t('carRequests.detail.exteriorColor')} value={detail.exterior_color ?? '—'} />
                  <Field
                    label={t('carRequests.detail.mileage')}
                    value={
                      detail.min_mileage || detail.max_mileage
                        ? `${detail.min_mileage != null ? formatNumber(detail.min_mileage, language) : ''}${detail.min_mileage || detail.max_mileage ? '–' : ''}${detail.max_mileage != null ? formatNumber(detail.max_mileage, language) : ''} km`
                        : t('common.all')
                    }
                  />
                  <Field
                    label={t('carRequests.detail.matches')}
                    value={String(detail.match_count)}
                  />
                  <Field
                    label={t('carRequests.detail.created')}
                    value={new Date(detail.created_at).toLocaleString()}
                  />
                  <Field
                    label={t('carRequests.detail.expires')}
                    value={new Date(detail.expires_at).toLocaleString()}
                  />
                  {detail.description && (
                    <div className="col-span-full">
                      <Field label={t('carRequests.detail.description')} value={detail.description} />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    {t('carRequests.detail.responses', { count: detail.responses.length })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {detail.responses.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('carRequests.detail.noResponses')}</p>
                  ) : (
                    detail.responses.map((response) => (
                      <div
                        key={response.id}
                        className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-foreground">
                            {response.dealer_business_name || response.showroom_name || '—'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {response.car_title || '—'}
                            {response.car_year ? ` (${response.car_year})` : ''}
                          </span>
                          {response.message && (
                            <span className="text-xs text-muted-foreground">{response.message}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          {response.car_price != null && response.car_price_currency && (
                            <span className="text-sm font-semibold text-foreground">
                              {formatCurrency(
                                response.car_price,
                                response.car_price_currency as Parameters<typeof formatCurrency>[1],
                                language,
                              )}
                            </span>
                          )}
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold ${RESPONSE_STATUS_STYLES[response.status]}`}
                          >
                            {t(`carRequestResponseStatuses.${response.status}`)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}

export default CarRequestDetailsPage;
