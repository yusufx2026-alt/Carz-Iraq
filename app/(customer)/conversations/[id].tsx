import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/common/screen';
import { ConversationThread } from '@/components/messages/conversation-thread';
import { useAuth } from '@/features/auth/useAuth';

export default function CustomerConversationScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('conversation.title') }} />
      {userId && <ConversationThread conversationId={id} currentUserId={userId} />}
    </Screen>
  );
}
