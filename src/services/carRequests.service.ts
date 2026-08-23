import {
  buildStoragePath,
  buildUniqueFilename,
  deleteStorageObject,
  resolveImageContentType,
  uploadImageAsset,
} from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import type { Car } from '@/types/car';
import type {
  CarRequest,
  CarRequestInsert,
  CarRequestResponse,
  CarRequestResponseWithVehicle,
  CarRequestSummary,
  CarRequestWithDetails,
} from '@/types/carRequest';
import type { CarRequestStatusEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

async function attachBrandModelNames<T extends { brand_id: string; model_id: string }>(
  rows: T[],
): Promise<(T & { brand_name: string; model_name: string })[]> {
  if (rows.length === 0) return [];
  const brandIds = [...new Set(rows.map((row) => row.brand_id))];
  const modelIds = [...new Set(rows.map((row) => row.model_id))];

  const [brandsResult, modelsResult] = await Promise.all([
    supabase.from('brands').select('id, name').in('id', brandIds),
    supabase.from('models').select('id, name').in('id', modelIds),
  ]);
  if (brandsResult.error) throw toAppError(brandsResult.error);
  if (modelsResult.error) throw toAppError(modelsResult.error);

  const brandNameById = new Map((brandsResult.data ?? []).map((brand) => [brand.id, brand.name]));
  const modelNameById = new Map((modelsResult.data ?? []).map((model) => [model.id, model.name]));

  return rows.map((row) => ({
    ...row,
    brand_name: brandNameById.get(row.brand_id) ?? '',
    model_name: modelNameById.get(row.model_id) ?? '',
  }));
}

async function resolveBrandModelName(
  brandId: string,
  modelId: string,
): Promise<{ brand_name: string; model_name: string }> {
  const [brandResult, modelResult] = await Promise.all([
    supabase.from('brands').select('name').eq('id', brandId).single(),
    supabase.from('models').select('name').eq('id', modelId).single(),
  ]);
  if (brandResult.error) throw toAppError(brandResult.error);
  if (modelResult.error) throw toAppError(modelResult.error);
  return { brand_name: brandResult.data.name, model_name: modelResult.data.name };
}

async function attachVehicleAndShowroom(
  responses: CarRequestResponse[],
): Promise<CarRequestResponseWithVehicle[]> {
  if (responses.length === 0) return [];
  const vehicleIds = [...new Set(responses.map((response) => response.vehicle_id))];
  const showroomIds = [...new Set(responses.map((response) => response.showroom_id))];

  const [vehiclesResult, showroomsResult] = await Promise.all([
    supabase.from('cars').select('*').in('id', vehicleIds),
    supabase.from('showrooms').select('id, name').in('id', showroomIds),
  ]);
  if (vehiclesResult.error) throw toAppError(vehiclesResult.error);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);

  const vehicleById = new Map((vehiclesResult.data ?? []).map((vehicle) => [vehicle.id, vehicle]));
  const showroomNameById = new Map(
    (showroomsResult.data ?? []).map((showroom) => [showroom.id, showroom.name]),
  );

  return responses.map((response) => ({
    ...response,
    vehicle: vehicleById.get(response.vehicle_id) as Car,
    showroom_name: showroomNameById.get(response.showroom_id) ?? '',
  }));
}

/**
 * Opportunistic expiry sweep (§34/§54) -- there is no scheduled job in this
 * environment, so the mobile app calls this RPC right before it lists
 * requests, the same "no cron, sweep on read" pattern documented on
 * expire_due_car_requests() itself. Best-effort: a failed sweep should never
 * block the list it's about to render.
 */
export async function sweepExpiredCarRequests(): Promise<void> {
  try {
    await supabase.rpc('expire_due_car_requests');
  } catch {
    // best-effort -- see doc comment above
  }
}

// ----------------------------------------------------------------------------
// Customer side
// ----------------------------------------------------------------------------

export interface ReferenceImagePickerAsset {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

/**
 * Uploads one reference image the customer picked in the create-request
 * wizard (§17 of docs/ARCHITECTURE.md, reversed by this migration). Uploaded
 * ahead of the request row existing -- see
 * 20260816092400_car_request_images.sql -- so the path is keyed by the
 * customer, not the not-yet-created request. Returns the storage path to
 * collect into reference_image_urls at final submit.
 */
export async function uploadCarRequestReferenceImage(
  customerId: string,
  asset: ReferenceImagePickerAsset,
): Promise<string> {
  const extension = (
    asset.fileName?.split('.').pop() ||
    asset.mimeType?.split('/').pop() ||
    'jpg'
  ).toLowerCase();
  const path = buildStoragePath(customerId, buildUniqueFilename(extension));
  await uploadImageAsset('car-request-images', path, asset.uri, resolveImageContentType(extension));
  return path;
}

/** Removes an uploaded-but-not-yet-submitted reference image, e.g. when the customer removes it during the wizard before creating the request. */
export async function deleteCarRequestReferenceImage(path: string): Promise<void> {
  await deleteStorageObject('car-request-images', path);
}

export async function createCarRequest(input: CarRequestInsert): Promise<CarRequest> {
  const { data, error } = await supabase.from('car_requests').insert(input).select('*').single();
  if (error) throw toAppError(error);
  return data;
}

/** Soft duplicate check (§36) -- advisory only, never blocks submission; the client shows "Create Anyway" alongside it. */
export async function findSimilarActiveCarRequest(
  customerId: string,
  brandId: string,
  modelId: string,
): Promise<CarRequest | null> {
  const { data, error } = await supabase
    .from('car_requests')
    .select('*')
    .eq('customer_id', customerId)
    .eq('brand_id', brandId)
    .eq('model_id', modelId)
    .in('status', ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE'])
    .maybeSingle();
  if (error) throw toAppError(error);
  return data;
}

export type CarRequestListTab = 'active' | 'closed' | 'expired' | 'cancelled';

const CUSTOMER_TAB_STATUSES: Record<CarRequestListTab, CarRequestStatusEnum[]> = {
  active: ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE'],
  closed: ['CLOSED'],
  expired: ['EXPIRED'],
  cancelled: ['CANCELLED'],
};

export async function listMyCarRequests(
  customerId: string,
  tab: CarRequestListTab,
): Promise<CarRequestSummary[]> {
  await sweepExpiredCarRequests();

  const { data, error } = await supabase
    .from('car_requests')
    .select('*')
    .eq('customer_id', customerId)
    .in('status', CUSTOMER_TAB_STATUSES[tab])
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return attachBrandModelNames(data ?? []);
}

export async function getCarRequestDetails(requestId: string): Promise<CarRequestWithDetails> {
  const [requestResult, responsesResult] = await Promise.all([
    supabase.from('car_requests').select('*').eq('id', requestId).single(),
    supabase
      .from('car_request_responses')
      .select('*')
      .eq('request_id', requestId)
      .order('created_at', { ascending: false }),
  ]);
  if (requestResult.error) throw toAppError(requestResult.error);
  if (responsesResult.error) throw toAppError(responsesResult.error);

  const names = await resolveBrandModelName(
    requestResult.data.brand_id,
    requestResult.data.model_id,
  );
  const responses = await attachVehicleAndShowroom(responsesResult.data ?? []);

  return { ...requestResult.data, ...names, responses };
}

export async function cancelCarRequest(requestId: string): Promise<void> {
  const { error } = await supabase
    .from('car_requests')
    .update({ status: 'CANCELLED' })
    .eq('id', requestId);
  if (error) throw toAppError(error);
}

export async function closeCarRequest(requestId: string): Promise<void> {
  const { error } = await supabase
    .from('car_requests')
    .update({ status: 'CLOSED' })
    .eq('id', requestId);
  if (error) throw toAppError(error);
}

export async function markCarRequestResponseViewed(responseId: string): Promise<void> {
  const { error } = await supabase
    .from('car_request_responses')
    .update({ status: 'VIEWED' })
    .eq('id', responseId);
  if (error) throw toAppError(error);
}

/**
 * Live updates for one request's detail screen (§42): a new response
 * arriving, or the request's own status changing. Scoped to a single open
 * screen, mounted/torn down there -- the same "not a blanket subscription"
 * discipline as subscribeToConversationMessages().
 */
export function subscribeToCarRequestUpdates(
  requestId: string,
  onChange: (payload: unknown) => void,
) {
  const channel = supabase
    .channel(`car-request:${requestId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'car_request_responses',
        filter: `request_id=eq.${requestId}`,
      },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'car_requests', filter: `id=eq.${requestId}` },
      onChange,
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

// ----------------------------------------------------------------------------
// Dealer side
// ----------------------------------------------------------------------------

export type DealerCarRequestTab = 'new' | 'responded' | 'closed' | 'expired';

/**
 * Only ever shows requests a car_request_matches row actually authorizes --
 * mirrors the RLS boundary, doesn't replace it (§49). "closed" folds in
 * CANCELLED too: the spec's own tab set (§19) has no fifth bucket for it, and
 * from the dealer's side a cancelled request is just as done as a closed one.
 */
export async function listMatchedCarRequests(
  showroomIds: string[],
  tab: DealerCarRequestTab,
): Promise<CarRequestSummary[]> {
  if (showroomIds.length === 0) return [];
  await sweepExpiredCarRequests();

  const { data: matches, error: matchesError } = await supabase
    .from('car_request_matches')
    .select('request_id')
    .in('showroom_id', showroomIds);
  if (matchesError) throw toAppError(matchesError);
  const requestIds = [...new Set((matches ?? []).map((match) => match.request_id))];
  if (requestIds.length === 0) return [];

  const { data: respondedRows, error: respondedError } = await supabase
    .from('car_request_responses')
    .select('request_id')
    .in('showroom_id', showroomIds)
    .in('request_id', requestIds);
  if (respondedError) throw toAppError(respondedError);
  const respondedRequestIds = new Set((respondedRows ?? []).map((row) => row.request_id));

  const statusFilter: CarRequestStatusEnum[] =
    tab === 'closed'
      ? ['CLOSED', 'CANCELLED']
      : tab === 'expired'
        ? ['EXPIRED']
        : ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE'];

  const { data, error } = await supabase
    .from('car_requests')
    .select('*')
    .in('id', requestIds)
    .in('status', statusFilter)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);

  const filtered = (data ?? []).filter((request) => {
    if (tab === 'new') return !respondedRequestIds.has(request.id);
    if (tab === 'responded') return respondedRequestIds.has(request.id);
    return true;
  });
  return attachBrandModelNames(filtered);
}

export async function getCarRequestForDealer(requestId: string): Promise<CarRequestWithDetails> {
  return getCarRequestDetails(requestId);
}

/** The dealer's own published inventory across every showroom they may respond from -- the response form's vehicle picker (§22/§48). */
export async function listRespondableVehicles(showroomIds: string[]): Promise<Car[]> {
  if (showroomIds.length === 0) return [];
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .in('showroom_id', showroomIds)
    .eq('status', 'PUBLISHED')
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return data ?? [];
}

export interface CreateCarRequestResponseInput {
  requestId: string;
  vehicleId: string;
  message?: string;
}

/** dealer_id/showroom_id are re-derived server-round-trip from the chosen vehicle, never trusted from the caller -- RLS re-checks all of this independently regardless (§46/§47), this just avoids sending values the caller would otherwise have to duplicate-track. */
export async function createCarRequestResponse(
  input: CreateCarRequestResponseInput,
): Promise<CarRequestResponse> {
  const { data: vehicle, error: vehicleError } = await supabase
    .from('cars')
    .select('id, showroom_id')
    .eq('id', input.vehicleId)
    .single();
  if (vehicleError) throw toAppError(vehicleError);

  const { data: showroom, error: showroomError } = await supabase
    .from('showrooms')
    .select('dealer_id')
    .eq('id', vehicle.showroom_id)
    .single();
  if (showroomError) throw toAppError(showroomError);

  const { data, error } = await supabase
    .from('car_request_responses')
    .insert({
      request_id: input.requestId,
      dealer_id: showroom.dealer_id,
      showroom_id: vehicle.showroom_id,
      vehicle_id: input.vehicleId,
      message: input.message?.trim() || null,
    })
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export async function withdrawCarRequestResponse(responseId: string): Promise<void> {
  const { error } = await supabase
    .from('car_request_responses')
    .update({ status: 'WITHDRAWN' })
    .eq('id', responseId);
  if (error) throw toAppError(error);
}
