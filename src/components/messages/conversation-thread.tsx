import { Send } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import {
  useConversationRealtime,
  useMessages,
  useSendMessage,
} from '@/features/messages/useConversation';
import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';
import { toAppError } from '@/utils/errors';

export interface ConversationThreadProps {
  conversationId: string;
  currentUserId: string;
}

/**
 * The minimal real chat surface "Contact Dealer" (§31) needs to open --
 * conversations/messages already existed as a service-layer stub with no
 * consumer anywhere in the app; this is the first screen to actually use it.
 * Deliberately minimal: text messages only, no attachments/editing UI (the
 * schema supports more; this phase only needed enough to satisfy the car
 * request flow's own terminal action).
 */
export function ConversationThread({ conversationId, currentUserId }: ConversationThreadProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const messagesQuery = useMessages(conversationId);
  const sendMutation = useSendMessage(conversationId);
  const primaryForeground = useThemeColor('primaryForeground');
  useConversationRealtime(conversationId);

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    sendMutation.mutate(
      { conversation_id: conversationId, sender_id: currentUserId, body },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
      keyboardVerticalOffset={90}
    >
      <View className="flex-1">
        <QueryBoundary
          query={messagesQuery}
          isEmpty={(messages) => messages.length === 0}
          emptyTitle={t('conversation.emptyTitle')}
        >
          {(messages) => (
            <FlatList
              data={messages}
              keyExtractor={(item) => item.id}
              inverted
              contentContainerClassName="gap-2 p-4"
              renderItem={({ item }) => {
                const isMine = item.sender_id === currentUserId;
                return (
                  <View
                    className={cn(
                      'max-w-[80%] rounded-lg px-3 py-2',
                      isMine ? 'self-end bg-primary' : 'self-start bg-secondary',
                    )}
                  >
                    <Text
                      className={isMine ? 'text-primary-foreground' : 'text-secondary-foreground'}
                    >
                      {item.deleted_at ? t('conversation.messageDeleted') : item.body}
                    </Text>
                  </View>
                );
              }}
            />
          )}
        </QueryBoundary>
      </View>

      <View className="flex-row items-end gap-2 border-t border-border p-3">
        <View className="flex-1">
          <Input
            value={draft}
            onChangeText={setDraft}
            placeholder={t('conversation.messagePlaceholder')}
            multiline
          />
        </View>
        <Button
          size="icon"
          onPress={send}
          loading={sendMutation.isPending}
          disabled={!draft.trim()}
          accessibilityLabel={t('conversation.send')}
        >
          <Send size={18} color={primaryForeground} />
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
