import { supabase } from '@/lib/supabase';
import type { Conversation, MessageInsert } from '@/types/conversation';
import { toAppError } from '@/utils/errors';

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
) {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq(participantColumn, id)
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (error) throw toAppError(error);
  return data;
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
