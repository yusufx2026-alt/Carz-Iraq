<<<<<<< HEAD
import { Redirect } from 'expo-router';
import React from 'react';

export default function CustomerConversationDetailsScreen() {
  return <Redirect href="/(customer)/(tabs)/requests" />;
=======
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/common/screen';
import { ConversationThread } from '@/components/messages/conversation-thread';
import { useAuth } from '@/features/auth/useAuth';
import {
  useConversationDetail,
  useMarkConversationRead,
} from '@/features/messages/useConversation';

export default function CustomerConversationScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const conversationQuery = useConversationDetail(id);
  const markReadMutation = useMarkConversationRead(id);

  useEffect(() => {
    markReadMutation.mutate('customer');
    // Only mark read once per opened thread, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: conversationQuery.data?.showroom_name || t('conversation.title'),
        }}
      />
      {userId && <ConversationThread conversationId={id} currentUserId={userId} />}
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
