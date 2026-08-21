<<<<<<< HEAD
/**
 * Messaging subsystem has been permanently removed from Carz Iraq.
 * All dealer <-> customer interactions are centered around Reverse Car Requests.
 */
export const useConversation = () => ({});
export const useConversationsList = () => ({ data: [], isLoading: false });
export const useGetOrCreateConversation = () => ({ mutate: () => {}, isPending: false });
=======
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as messagesService from '@/services/messages.service';
import type { GetOrCreateConversationInput } from '@/services/messages.service';
import type { MessageInsert } from '@/types/conversation';

export function useGetOrCreateConversation() {
  return useMutation({
    mutationFn: (input: GetOrCreateConversationInput) =>
      messagesService.getOrCreateConversation(input),
  });
}

export function useMyConversations(customerId: string | null) {
  return useQuery({
    queryKey: queryKeys.conversations.list(customerId ?? ''),
    queryFn: () => messagesService.listConversations('customer_id', customerId as string),
    enabled: !!customerId,
  });
}

export function useShowroomConversations(showroomIds: string[], limit?: number) {
  return useQuery({
    queryKey: queryKeys.conversations.showroomList(showroomIds),
    queryFn: () => messagesService.listShowroomConversations(showroomIds, limit),
    enabled: showroomIds.length > 0,
  });
}

export function useConversationDetail(conversationId: string) {
  return useQuery({
    queryKey: queryKeys.conversations.detail(conversationId),
    queryFn: () => messagesService.getConversationById(conversationId),
  });
}

export function useMarkConversationRead(conversationId: string) {
  return useMutation({
    mutationFn: (role: 'customer' | 'showroom') =>
      messagesService.markConversationRead(conversationId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    },
  });
}

export function useMessages(conversationId: string) {
  return useQuery({
    queryKey: queryKeys.conversations.messages(conversationId),
    queryFn: () => messagesService.listMessages(conversationId),
  });
}

export function useSendMessage(conversationId: string) {
  return useMutation({
    mutationFn: (message: MessageInsert) => messagesService.sendMessage(message),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.conversations.messages(conversationId),
      });
      // Also refreshes the inbox list's last-message time/ordering and the
      // other party's unread badge once they revisit it -- no separate
      // global Realtime subscription for that (see messages.service.ts).
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    },
  });
}

/** Scoped to one open thread at a time -- see messages.service.ts's own note on this. */
export function useConversationRealtime(conversationId: string) {
  useEffect(() => {
    const unsubscribe = messagesService.subscribeToConversationMessages(conversationId, () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.conversations.messages(conversationId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    });
    return unsubscribe;
  }, [conversationId]);
}
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
