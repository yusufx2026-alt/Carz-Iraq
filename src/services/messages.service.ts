import { supabase } from '@/lib/supabase';
import type { MessageInsert } from '@/types/conversation';
import { toAppError } from '@/utils/errors';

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
