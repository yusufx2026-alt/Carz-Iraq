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
    });
    return unsubscribe;
  }, [conversationId]);
}
