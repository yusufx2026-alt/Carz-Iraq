import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

// ============================================================================
// Types
// ============================================================================

export type CarRequestStatus =
  | 'OPEN'
  | 'MATCHING'
  | 'RESPONSES_AVAILABLE'
  | 'CLOSED'
  | 'EXPIRED'
  | 'CANCELLED';

export type CarRequestResponseStatus = 'SENT' | 'VIEWED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';

export interface CarRequest {
  id: string;
  customer_id: string;
  brand_id: string;
  model_id: string;
  min_year: number | null;
  max_year: number | null;
  min_price: number | null;
  max_price: number | null;
  currency: string;
  condition: string | null;
  body_type: string | null;
  fuel_type: string | null;
  transmission: string | null;
  exterior_color: string | null;
  min_mileage: number | null;
  max_mileage: number | null;
  governorate: string | null;
  description: string | null;
  status: CarRequestStatus;
  response_count: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
  // Joined
  customer_name?: string;
  brand_name?: string;
  model_name?: string;
}

export interface CarRequestResponse {
  id: string;
  request_id: string;
  showroom_id: string;
  vehicle_id: string;
  status: CarRequestResponseStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  showroom_name?: string;
  dealer_business_name?: string;
  car_year?: number;
  car_price?: number;
  car_price_currency?: string;
  car_title?: string;
}

export interface CarRequestDetail extends CarRequest {
  responses: CarRequestResponse[];
  match_count: number;
}

// ============================================================================
// List
// ============================================================================

export type CarRequestStatusFilter = CarRequestStatus | 'all';
export type CarRequestSortKey = 'newest' | 'oldest' | 'expires_asc' | 'responses_desc';

export interface CarRequestListParams {
  search: string;
  status: CarRequestStatusFilter;
  sort: CarRequestSortKey;
  page: number;
  pageSize: number;
}

export interface CarRequestListResult {
  rows: CarRequest[];
  totalCount: number;
}

export async function getCarRequests(
  params: CarRequestListParams,
): Promise<CarRequestListResult> {
  let query = supabase
    .from('car_requests')
    .select(
      `
      *,
      profiles!customer_id (full_name),
      brands!brand_id (name),
      models!model_id (name)
    `,
      { count: 'exact' },
    );

  if (params.status !== 'all') {
    query = query.eq('status', params.status);
  }

  const term = params.search.trim();
  if (term) {
    // Search by description only — customer identity is protected
    query = query.ilike('description', `%${term}%`);
  }

  const sortMap: Record<CarRequestSortKey, { col: string; asc: boolean }> = {
    newest: { col: 'created_at', asc: false },
    oldest: { col: 'created_at', asc: true },
    expires_asc: { col: 'expires_at', asc: true },
    responses_desc: { col: 'response_count', asc: false },
  };
  const { col, asc } = sortMap[params.sort];
  query = query
    .order(col, { ascending: asc })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  const rows: CarRequest[] = (data ?? []).map((row: Record<string, unknown>) => {
    const profile = row['profiles'] as { full_name?: string } | null;
    const brand = row['brands'] as { name?: string } | null;
    const model = row['models'] as { name?: string } | null;
    return {
      ...(row as Omit<CarRequest, 'customer_name' | 'brand_name' | 'model_name'>),
      customer_name: profile?.full_name ?? undefined,
      brand_name: brand?.name ?? undefined,
      model_name: model?.name ?? undefined,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

// ============================================================================
// Detail
// ============================================================================

export async function getCarRequest(id: string): Promise<CarRequestDetail> {
  const [requestRes, responsesRes, matchesRes] = await Promise.all([
    supabase
      .from('car_requests')
      .select(
        `
        *,
        profiles!customer_id (full_name),
        brands!brand_id (name),
        models!model_id (name)
      `,
      )
      .eq('id', id)
      .single(),
    supabase
      .from('car_request_responses')
      .select(
        `
        *,
        showrooms!showroom_id (
          name,
          dealers!dealer_id (business_name)
        ),
        cars!vehicle_id (title, year, price_amount, price_currency)
      `,
      )
      .eq('request_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('car_request_matches')
      .select('id', { count: 'exact', head: true })
      .eq('request_id', id),
  ]);

  if (requestRes.error) throw toAppError(requestRes.error);
  if (responsesRes.error) throw toAppError(responsesRes.error);

  const row = requestRes.data as Record<string, unknown>;
  const profile = row['profiles'] as { full_name?: string } | null;
  const brand = row['brands'] as { name?: string } | null;
  const model = row['models'] as { name?: string } | null;

  const request: CarRequest = {
    ...(row as Omit<CarRequest, 'customer_name' | 'brand_name' | 'model_name'>),
    customer_name: profile?.full_name ?? undefined,
    brand_name: brand?.name ?? undefined,
    model_name: model?.name ?? undefined,
  };

  const responses: CarRequestResponse[] = (responsesRes.data ?? []).map(
    (r: Record<string, unknown>) => {
      const showroom = r['showrooms'] as
        | { name?: string; dealers?: { business_name?: string } }
        | null;
      const car = r['cars'] as
        | { title?: string; year?: number; price_amount?: number; price_currency?: string }
        | null;
      return {
        ...(r as Omit<
          CarRequestResponse,
          'showroom_name' | 'dealer_business_name' | 'car_year' | 'car_price' | 'car_price_currency' | 'car_title'
        >),
        showroom_name: showroom?.name ?? undefined,
        dealer_business_name: showroom?.dealers?.business_name ?? undefined,
        car_title: car?.title ?? undefined,
        car_year: car?.year ?? undefined,
        car_price: car?.price_amount ?? undefined,
        car_price_currency: car?.price_currency ?? undefined,
      };
    },
  );

  return {
    ...request,
    responses,
    match_count: matchesRes.count ?? 0,
  };
}
