<<<<<<< HEAD
import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Messaging has been permanently removed in favor of direct
 * Reverse Car Requests & Dealer Quote Responses, plus Phone & WhatsApp.
 */
export default function CustomerMessagesTabScreen() {
  return <Redirect href="/(customer)/(tabs)/requests" />;
=======
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchBar } from '@/components/ui/search-bar';
import { Text } from '@/components/ui/text';
import type { LanguageCode } from '@/constants/languages';
import { useAuth } from '@/features/auth/useAuth';
import { useMyConversations } from '@/features/messages/useConversation';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import type { ConversationSummary } from '@/services/messages.service';
import { useLocaleStore } from '@/stores/localeStore';
import { formatRelativeTime } from '@/utils/time';

function ConversationRow({
  conversation,
  language,
}: {
  conversation: ConversationSummary;
  language: LanguageCode;
}) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={() => router.push(`/(customer)/conversations/${conversation.id}`)}
      accessibilityRole="button"
      className="flex-row items-center gap-3 border-b border-border py-3"
    >
      <Avatar
        uri={
          conversation.showroom_logo_url
            ? getPublicUrl('showroom-images', conversation.showroom_logo_url)
            : null
        }
        name={conversation.showroom_name}
        size={48}
      />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="label" numberOfLines={1} className="flex-1">
            {conversation.showroom_name || t('conversation.unknownShowroom')}
          </Text>
          {conversation.last_message_at && (
            <Text variant="caption">
              {formatRelativeTime(conversation.last_message_at, language)}
            </Text>
          )}
        </View>
        {conversation.car_title && (
          <Text variant="caption" numberOfLines={1}>
            {conversation.car_title}
          </Text>
        )}
      </View>
      {conversation.customer_unread_count > 0 && (
        <Badge label={String(conversation.customer_unread_count)} />
      )}
    </Pressable>
  );
}

export default function CustomerMessagesScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const [search, setSearch] = useState('');
  const conversationsQuery = useMyConversations(userId);
  const primary = useThemeColor('primary');

  return (
    <Screen edges={['top']}>
      <View className="gap-3 px-4 pb-2 pt-3">
        <Text variant="title">{t('nav.messages')}</Text>
        <SearchBar
          placeholder={t('conversation.searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          clearAccessibilityLabel={t('common.clear')}
        />
      </View>

      <QueryBoundary
        query={conversationsQuery}
        isEmpty={(conversations) => conversations.length === 0}
        emptyTitle={t('emptyStates.messages.title')}
        emptyDescription={t('emptyStates.messages.description')}
      >
        {(conversations) => {
          const term = search.trim().toLowerCase();
          const filtered = term
            ? conversations.filter(
                (conversation) =>
                  conversation.showroom_name.toLowerCase().includes(term) ||
                  (conversation.car_title ?? '').toLowerCase().includes(term),
              )
            : conversations;

          if (filtered.length === 0) {
            return <EmptyState title={t('conversation.noSearchResults')} />;
          }

          return (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              contentContainerClassName="px-4 pb-6"
              refreshControl={
                <RefreshControl
                  refreshing={conversationsQuery.isRefetching}
                  onRefresh={() => void conversationsQuery.refetch()}
                  tintColor={primary}
                />
              }
              renderItem={({ item }) => <ConversationRow conversation={item} language={language} />}
            />
          );
        }}
      </QueryBoundary>
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
