import type { CurrencyCode } from '@/constants/currency';
import type {
  AppointmentStatusEnum,
  CarRequestStatusEnum,
  DealerVerificationStatusEnum,
  ListingStatusEnum,
  PaymentStatusEnum,
  ShowroomStatusEnum,
  UserRoleEnum,
} from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESULT_LIMIT = 5;

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

export type SearchResult =
  | { kind: 'USER'; id: string; fullName: string | null; email: string | null; role: UserRoleEnum }
  | {
      kind: 'DEALER';
      id: string;
      businessName: string;
      verificationStatus: DealerVerificationStatusEnum;
    }
  | { kind: 'SHOWROOM'; id: string; dealerId: string; name: string; status: ShowroomStatusEnum }
  | { kind: 'VEHICLE'; id: string; title: string; status: ListingStatusEnum }
  | { kind: 'CAR_REQUEST'; id: string; description: string | null; status: CarRequestStatusEnum }
  | { kind: 'APPOINTMENT'; id: string; scheduledFor: string; status: AppointmentStatusEnum }
  | {
      kind: 'PAYMENT';
      id: string;
      amount: number;
      currency: CurrencyCode;
      status: PaymentStatusEnum;
    };

export interface SearchResults {
  users: SearchResult[];
  dealers: SearchResult[];
  showrooms: SearchResult[];
  vehicles: SearchResult[];
  carRequests: SearchResult[];
  appointments: SearchResult[];
  payments: SearchResult[];
}

const EMPTY_RESULTS: SearchResults = {
  users: [],
  dealers: [],
  showrooms: [],
  vehicles: [],
  carRequests: [],
  appointments: [],
  payments: [],
};

async function searchUsers(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase.from('profiles').select('id, full_name, email, role').limit(RESULT_LIMIT);
  query = isUuid
    ? query.eq('id', term)
    : query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'USER' as const,
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
  }));
}

async function searchDealers(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase
    .from('dealers')
    .select('id, business_name, verification_status')
    .limit(RESULT_LIMIT);
  query = isUuid ? query.eq('id', term) : query.ilike('business_name', `%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'DEALER' as const,
    id: row.id,
    businessName: row.business_name,
    verificationStatus: row.verification_status,
  }));
}

async function searchShowrooms(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase.from('showrooms').select('id, dealer_id, name, status').limit(RESULT_LIMIT);
  query = isUuid ? query.eq('id', term) : query.ilike('name', `%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'SHOWROOM' as const,
    id: row.id,
    dealerId: row.dealer_id,
    name: row.name,
    status: row.status,
  }));
}

async function searchVehicles(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase.from('cars').select('id, title, status').limit(RESULT_LIMIT);
  query = isUuid ? query.eq('id', term) : query.or(`title.ilike.%${term}%,vin.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'VEHICLE' as const,
    id: row.id,
    title: row.title,
    status: row.status,
  }));
}

async function searchCarRequests(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase.from('car_requests').select('id, description, status').limit(RESULT_LIMIT);
  query = isUuid ? query.eq('id', term) : query.ilike('description', `%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'CAR_REQUEST' as const,
    id: row.id,
    description: row.description,
    status: row.status,
  }));
}

/** No free-text field of its own (customer/showroom are joins) -- only ever reachable by exact ID, never fabricated relevance off an internal notes field. */
async function searchAppointments(term: string, isUuid: boolean): Promise<SearchResult[]> {
  if (!isUuid) return [];
  const { data, error } = await supabase
    .from('appointments')
    .select('id, scheduled_for, status')
    .eq('id', term)
    .limit(RESULT_LIMIT);
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'APPOINTMENT' as const,
    id: row.id,
    scheduledFor: row.scheduled_for,
    status: row.status,
  }));
}

async function searchPayments(term: string, isUuid: boolean): Promise<SearchResult[]> {
  let query = supabase.from('payments').select('id, amount, currency, status').limit(RESULT_LIMIT);
  query = isUuid ? query.eq('id', term) : query.ilike('external_reference', `%${term}%`);
  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => ({
    kind: 'PAYMENT' as const,
    id: row.id,
    amount: row.amount,
    currency: row.currency as CurrencyCode,
    status: row.status,
  }));
}

/**
 * A fast "jump to a record" widget, not a substitute for each module's own
 * advanced filters (Users/Dealers/Vehicles pages already have those, with
 * more fields and real pagination). Every table read here is already
 * `is_admin()`-readable -- no new RLS needed for this phase.
 */
export async function globalSearch(rawTerm: string): Promise<SearchResults> {
  const term = sanitizeForOrFilter(rawTerm.trim());
  if (term.length < 2) return EMPTY_RESULTS;
  const isUuid = UUID_RE.test(term);

  const [users, dealers, showrooms, vehicles, carRequests, appointments, payments] =
    await Promise.all([
      searchUsers(term, isUuid),
      searchDealers(term, isUuid),
      searchShowrooms(term, isUuid),
      searchVehicles(term, isUuid),
      searchCarRequests(term, isUuid),
      searchAppointments(term, isUuid),
      searchPayments(term, isUuid),
    ]);

  return { users, dealers, showrooms, vehicles, carRequests, appointments, payments };
}
