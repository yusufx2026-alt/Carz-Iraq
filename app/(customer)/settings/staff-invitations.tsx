import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import {
  useAcceptStaffInvite,
  useDeclineStaffInvite,
  useMyPendingStaffInvites,
} from '@/features/showrooms/useShowroomStaff';
import { useThemeColor } from '@/hooks/useThemeColor';
import { toAppError } from '@/utils/errors';

export default function StaffInvitationsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const invitesQuery = useMyPendingStaffInvites(userId);
  const acceptMutation = useAcceptStaffInvite();
  const declineMutation = useDeclineStaffInvite();
  const primary = useThemeColor('primary');

  const accept = (staffId: string) => {
    if (!userId) return;
    acceptMutation.mutate(
      { staffId, profileId: userId },
      {
        onSuccess: () =>
          toast.success(
            t('dealerShowroom.inviteAcceptedTitle'),
            t('dealerShowroom.inviteAcceptedBody'),
          ),
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const decline = (staffId: string) => {
    declineMutation.mutate(staffId, {
      onSuccess: () =>
        toast.success(
          t('dealerShowroom.inviteDeclinedTitle'),
          t('dealerShowroom.inviteDeclinedBody'),
        ),
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerShowroom.myInvitations') }} />

      {invitesQuery.isPending ? (
        <LoadingState />
      ) : invitesQuery.isError ? (
        <ErrorState error={invitesQuery.error} onRetry={() => void invitesQuery.refetch()} />
      ) : (invitesQuery.data ?? []).length === 0 ? (
        <EmptyState
          title={t('dealerShowroom.noInvitesTitle')}
          description={t('dealerShowroom.noInvitesDescription')}
        />
      ) : (
        <FlatList
          data={invitesQuery.data}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          refreshControl={
            <RefreshControl
              refreshing={invitesQuery.isRefetching}
              onRefresh={() => void invitesQuery.refetch()}
              tintColor={primary}
            />
          }
          renderItem={({ item }) => (
            <Card>
              <CardContent className="gap-3">
                <Text variant="label">
                  {t('dealerShowroom.invitedToShowroom', { name: item.showroom_name })}
                </Text>
                <Text variant="caption">{t(`dealerShowroom.staffRole.${item.staff_role}`)}</Text>
                <View className="flex-row gap-3">
                  <Button
                    variant="outline"
                    label={t('dealerShowroom.declineInvite')}
                    onPress={() => decline(item.id)}
                    loading={declineMutation.isPending}
                    className="flex-1"
                  />
                  <Button
                    label={t('dealerShowroom.acceptInvite')}
                    onPress={() => accept(item.id)}
                    loading={acceptMutation.isPending}
                    className="flex-1"
                  />
                </View>
              </CardContent>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
