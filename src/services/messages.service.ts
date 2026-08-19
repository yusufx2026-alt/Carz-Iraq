import { supabase } from '@/lib/supabase';
import type { Conversation, MessageInsert } from '@/types/conversation';
import { toAppError } from '@/utils/errors';

/** The inbox/thread-header display shape: a conversation plus the showroom/car names it doesn't itself carry. */
export interface ConversationSummary extends Conversation {
  showroom_name: string;
  showroom_logo_url: string | null;
  car_title: string | null;
}

/**
 * Resolves showroom/car display names for a batch of conversations.
 * Tolerant of an unresolvable showroom row the same way listCarsByIds() is
 * for favorites (cars.service.ts): showrooms_select only lets a non-member
 * read an APPROVED showroom, so a showroom that's since been
 * suspended/rejected would otherwise silently break this join. A customer's
 * own message history stays visible either way -- it just falls back to an
 * empty name rather than erroring the whole list.
 */
async function attachConversationDisplay(rows: Conversation[]): Promise<ConversationSummary[]> {
  if (rows.length === 0) return [];
  const showroomIds = [...new Set(rows.map((row) => row.showroom_id))];
  const carIds = [...new Set(rows.map((row) => row.car_id).filter((id): id is string => !!id))];

  const [showroomsResult, carsResult] = await Promise.all([
    supabase.from('showrooms').select('id, name, logo_url').in('id', showroomIds),
    carIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', carIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[], error: null }),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (carsResult.error) throw toAppError(carsResult.error);

  const showroomById = new Map((showroomsResult.data ?? []).map((s) => [s.id, s]));
  const carTitleById = new Map((carsResult.data ?? []).map((c) => [c.id, c.title]));

  return rows.map((row) => {
    const showroom = showroomById.get(row.showroom_id);
    return {
      ...row,
      showroom_name: showroom?.name ?? '',
      showroom_logo_url: showroom?.logo_url ?? null,
      car_title: row.car_id ? (carTitleById.get(row.car_id) ?? null) : null,
    };
  });
}

export interface GetOrCreateConversationInput {
  customerId: string;
  showroomId: string;
  carId?: string | null;
}

/**
 * Reuses the existing thread for this (customer, showroom, car) combination
 * if one exists -- conversations' own unique constraint keys on exactly this
 * triple -- otherwise starts one. The one entry point "Contact Dealer"
 * (car requests, car detail) needs; never a second messaging system.
 */
export async function getOrCreateConversation(
  input: GetOrCreateConversationInput,
): Promise<Conversation> {
  let existingQuery = supabase
    .from('conversations')
    .select('*')
    .eq('customer_id', input.customerId)
    .eq('showroom_id', input.showroomId);
  existingQuery = input.carId
    ? existingQuery.eq('car_id', input.carId)
    : existingQuery.is('car_id', null);

  const { data: existing, error: existingError } = await existingQuery.maybeSingle();
  if (existingError) throw toAppError(existingError);
  if (existing) return existing;

  const { data: created, error: createError } = await supabase
    .from('conversations')
    .insert({
      customer_id: input.customerId,
      showroom_id: input.showroomId,
      car_id: input.carId ?? null,
    })
    .select('*')
    .single();
  if (createError) throw toAppError(createError);
  return created;
}

export async function listConversations(
  participantColumn: 'customer_id' | 'showroom_id',
  id: string,
): Promise<ConversationSummary[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq(participantColumn, id)
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (error) throw toAppError(error);
  return attachConversationDisplay(data ?? []);
}

export async function getConversationById(conversationId: string): Promise<ConversationSummary> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .single();
  if (error) throw toAppError(error);
  const summaries = await attachConversationDisplay([data]);
  return summaries[0]!; // attachConversationDisplay maps 1:1, so a single-row input always yields a single-row output
}

/**
 * Resets the caller's side of the unread counter when they open a thread --
 * the same "client-driven, on open" pattern as notifications.is_read and
 * car request responses' VIEWED transition. Only the counter is touched;
 * per-message is_read/read_at stays unused (no read-receipts UI exists to
 * consume it, per docs/ARCHITECTURE.md §17).
 */
export async function markConversationRead(
  conversationId: string,
  role: 'customer' | 'showroom',
): Promise<void> {
  const update = role === 'customer' ? { customer_unread_count: 0 } : { showroom_unread_count: 0 };
  const { error } = await supabase.from('conversations').update(update).eq('id', conversationId);
  if (error) throw toAppError(error);
}

export async function listMessages(conversationId: string) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  return data;
}

export async function sendMessage(message: MessageInsert) {
  const { data, error } = await supabase.from('messages').insert(message).select('*').single();
  if (error) throw toAppError(error);
  return data;
}

/**
 * Realtime is deliberately scoped to one open conversation at a time (not a
 * global subscription mounted for the whole app) -- see docs/ARCHITECTURE.md
 * "Realtime strategy". Call the returned unsubscribe function on unmount.
 */
export function subscribeToConversationMessages(
  conversationId: string,
  onInsert: (payload: unknown) => void,
) {
  const channel = supabase
    .channel(`conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      onInsert,
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
