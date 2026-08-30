import type { CarRequestResponseStatusEnum, CarRequestStatusEnum } from '@/types/database.types';
import type { Profile } from '@/types/profile';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type CarRequestListStatusFilter = CarRequestStatusEnum | 'all';

export interface CarRequestListParams {
  search: string;
  status: CarRequestListStatusFilter;
  page: number;
  pageSize: number;
}

type CarRequest =
  import('@/types/database.types').Database['public']['Tables']['car_requests']['Row'];

export interface CarRequestListRow {
  request: CarRequest;
  customerName: string | null;
  brandName: string | null;
  modelName: string | null;
}

export interface CarRequestListResult {
  rows: CarRequestListRow[];
  totalCount: number;
}

/**
 * Read-oriented admin module (§21/§54 of the prompt): no status mutation is
 * exposed here -- the customer-driven lifecycle from Prompt 23 already
 * covers CANCELLED/CLOSED, and the opportunistic sweep covers EXPIRED. An
 * admin inspects requests/matches/responses, they don't drive the workflow.
 */
export async function getCarRequests(params: CarRequestListParams): Promise<CarRequestListResult> {
  let query = supabase.from('car_requests').select('*', { count: 'exact' });

  if (params.status !== 'all') query = query.eq('status', params.status);

  const term = params.search.trim();
  if (term) query = query.ilike('description', `%${term}%`);

  query = query.order('created_at', { ascending: false });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: requests, error, count } = await query;
  if (error) throw toAppError(error);
  if (!requests || requests.length === 0) return { rows: [], totalCount: count ?? 0 };

  const customerIds = [...new Set(requests.map((request) => request.customer_id))];
  const brandIds = [...new Set(requests.map((request) => request.brand_id))];
  const modelIds = [...new Set(requests.map((request) => request.model_id))];

  const [customersResult, brandsResult, modelsResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name').in('id', customerIds),
    supabase.from('brands').select('id, name').in('id', brandIds),
    supabase.from('models').select('id, name').in('id', modelIds),
  ]);
  if (customersResult.error) throw toAppError(customersResult.error);
  if (brandsResult.error) throw toAppError(brandsResult.error);
  if (modelsResult.error) throw toAppError(modelsResult.error);

  const nameByCustomerId = new Map(customersResult.data.map((row) => [row.id, row.full_name]));
  const nameByBrandId = new Map(brandsResult.data.map((row) => [row.id, row.name]));
  const nameByModelId = new Map(modelsResult.data.map((row) => [row.id, row.name]));

  const rows: CarRequestListRow[] = requests.map((request) => ({
    request,
    customerName: nameByCustomerId.get(request.customer_id) ?? null,
    brandName: nameByBrandId.get(request.brand_id) ?? null,
    modelName: nameByModelId.get(request.model_id) ?? null,
  }));

  return { rows, totalCount: count ?? 0 };
}

export interface CarRequestStatistics {
  total: number;
  open: number;
  matching: number;
  responsesAvailable: number;
  closed: number;
  expired: number;
  cancelled: number;
}

export async function getCarRequestStatistics(): Promise<CarRequestStatistics> {
  const headCount = () => supabase.from('car_requests').select('*', { count: 'exact', head: true });

  const [total, open, matching, responsesAvailable, closed, expired, cancelled] = await Promise.all(
    [
      headCount(),
      headCount().eq('status', 'OPEN'),
      headCount().eq('status', 'MATCHING'),
      headCount().eq('status', 'RESPONSES_AVAILABLE'),
      headCount().eq('status', 'CLOSED'),
      headCount().eq('status', 'EXPIRED'),
      headCount().eq('status', 'CANCELLED'),
    ],
  );

  for (const result of [total, open, matching, responsesAvailable, closed, expired, cancelled]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    open: open.count ?? 0,
    matching: matching.count ?? 0,
    responsesAvailable: responsesAvailable.count ?? 0,
    closed: closed.count ?? 0,
    expired: expired.count ?? 0,
    cancelled: cancelled.count ?? 0,
  };
}

export interface CarRequestMatchRow {
  id: string;
  showroomId: string;
  showroomName: string | null;
  matchedAt: string;
}

export interface CarRequestResponseRow {
  id: string;
  dealerId: string;
  dealerName: string | null;
  showroomId: string;
  showroomName: string | null;
  vehicleId: string;
  vehicleTitle: string | null;
  message: string | null;
  status: CarRequestResponseStatusEnum;
  createdAt: string;
}

export interface CarRequestDetail {
  request: CarRequest;
  customer: Profile | null;
  brandName: string | null;
  modelName: string | null;
  matches: CarRequestMatchRow[];
  responses: CarRequestResponseRow[];
}

export async function getCarRequest(requestId: string): Promise<CarRequestDetail> {
  const { data: request, error } = await supabase
    .from('car_requests')
    .select('*')
    .eq('id', requestId)
    .single();
  if (error) throw toAppError(error);

  const [customerResult, brandResult, modelResult, matchesResult, responsesResult] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', request.customer_id).maybeSingle(),
      supabase.from('brands').select('name').eq('id', request.brand_id).maybeSingle(),
      supabase.from('models').select('name').eq('id', request.model_id).maybeSingle(),
      supabase
        .from('car_request_matches')
        .select('id, showroom_id, matched_at')
        .eq('request_id', requestId)
        .order('matched_at', { ascending: false }),
      supabase
        .from('car_request_responses')
        .select('*')
        .eq('request_id', requestId)
        .order('created_at', { ascending: false }),
    ]);
  if (customerResult.error) throw toAppError(customerResult.error);
  if (brandResult.error) throw toAppError(brandResult.error);
  if (modelResult.error) throw toAppError(modelResult.error);
  if (matchesResult.error) throw toAppError(matchesResult.error);
  if (responsesResult.error) throw toAppError(responsesResult.error);

  const matchRows = matchesResult.data ?? [];
  const responseRows = responsesResult.data ?? [];

  const showroomIds = [
    ...new Set([
      ...matchRows.map((row) => row.showroom_id),
      ...responseRows.map((row) => row.showroom_id),
    ]),
  ];
  const dealerIds = [...new Set(responseRows.map((row) => row.dealer_id))];
  const vehicleIds = [...new Set(responseRows.map((row) => row.vehicle_id))];

  const [showroomsResult, dealersResult, vehiclesResult] = await Promise.all([
    showroomIds.length > 0
      ? supabase.from('showrooms').select('id, name').in('id', showroomIds)
      : Promise.resolve({ data: [], error: null }),
    dealerIds.length > 0
      ? supabase.from('dealers').select('id, business_name').in('id', dealerIds)
      : Promise.resolve({ data: [], error: null }),
    vehicleIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', vehicleIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (dealersResult.error) throw toAppError(dealersResult.error);
  if (vehiclesResult.error) throw toAppError(vehiclesResult.error);

  const showroomNameById = new Map((showroomsResult.data ?? []).map((row) => [row.id, row.name]));
  const dealerNameById = new Map(
    (dealersResult.data ?? []).map((row) => [row.id, row.business_name]),
  );
  const vehicleTitleById = new Map((vehiclesResult.data ?? []).map((row) => [row.id, row.title]));

  const matches: CarRequestMatchRow[] = matchRows.map((row) => ({
    id: row.id,
    showroomId: row.showroom_id,
    showroomName: showroomNameById.get(row.showroom_id) ?? null,
    matchedAt: row.matched_at,
  }));

  const responses: CarRequestResponseRow[] = responseRows.map((row) => ({
    id: row.id,
    dealerId: row.dealer_id,
    dealerName: dealerNameById.get(row.dealer_id) ?? null,
    showroomId: row.showroom_id,
    showroomName: showroomNameById.get(row.showroom_id) ?? null,
    vehicleId: row.vehicle_id,
    vehicleTitle: vehicleTitleById.get(row.vehicle_id) ?? null,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  }));

  return {
    request,
    customer: customerResult.data,
    brandName: brandResult.data?.name ?? null,
    modelName: modelResult.data?.name ?? null,
    matches,
    responses,
  };
}
