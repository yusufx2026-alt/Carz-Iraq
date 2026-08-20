import { router, Stack } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import {
  useActiveShowroomId,
  useCanManageShowroom,
} from '@/features/dealerContext/useDealerContext';
import {
  useRemoveStaff,
  useShowroomStaff,
  useUpdateStaffRole,
} from '@/features/showrooms/useShowroomStaff';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';
import type { ShowroomStaffWithProfile } from '@/services/showrooms.service';
import { toAppError } from '@/utils/errors';

export default function ShowroomStaffScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { activeShowroomId } = useActiveShowroomId();
  const staffQuery = useShowroomStaff(activeShowroomId ?? '');
  const canManageQuery = useCanManageShowroom(activeShowroomId);
  const updateRoleMutation = useUpdateStaffRole(activeShowroomId ?? '');
  const removeMutation = useRemoveStaff(activeShowroomId ?? '');
  const [removeTarget, setRemoveTarget] = useState<ShowroomStaffWithProfile | null>(null);
  const canManage = !!canManageQuery.data;
  const primary = useThemeColor('primary');

  const toggleRole = (staff: ShowroomStaffWithProfile) => {
    const nextRole = staff.staff_role === 'MANAGER' ? 'SALES_AGENT' : 'MANAGER';
    updateRoleMutation.mutate(
      { staffId: staff.id, role: nextRole },
      { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
    );
  };

  const confirmRemove = () => {
    if (!removeTarget) return;
    removeMutation.mutate(removeTarget.id, {
      onSuccess: () => setRemoveTarget(null),
      onError: (error) => {
        setRemoveTarget(null);
        toast.error(t('errors.title'), toAppError(error).message);
      },
    });
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealerShowroom.staff'),
          headerRight: canManage
            ? () => (
                <Pressable
                  onPress={() => router.push('/(dealer)/showroom/staff/invite')}
                  accessibilityRole="button"
                  accessibilityLabel={t('dealerShowroom.inviteStaff')}
                >
                  <Plus size={22} />
                </Pressable>
              )
            : undefined,
        }}
      />

      {staffQuery.isPending ? (
        <LoadingState />
      ) : staffQuery.isError ? (
        <ErrorState error={staffQuery.error} onRetry={() => void staffQuery.refetch()} />
      ) : (staffQuery.data ?? []).length === 0 ? (
        <EmptyState title={t('dealerShowroom.noStaffTitle')} />
      ) : (
        <FlatList
          data={staffQuery.data}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          refreshControl={
            <RefreshControl
              refreshing={staffQuery.isRefetching}
              onRefresh={() => void staffQuery.refetch()}
              tintColor={primary}
            />
          }
          renderItem={({ item }) => {
            const isSelf = item.profile_id === userId;
            return (
              <Card className="flex-row items-center gap-3">
                <Avatar
                  uri={getAvatarUrl(item.profile_avatar_url)}
                  name={item.profile_name}
                  size={44}
                />
                <View className="flex-1 gap-1">
                  <Text variant="label">
                    {item.profile_name || t('dealerShowroom.unknownStaffName')}
                  </Text>
                  <View className="flex-row gap-2">
                    <Badge
                      variant="secondary"
                      label={t(`dealerShowroom.staffRole.${item.staff_role}`)}
                    />
                    <Badge
                      variant={item.status === 'ACTIVE' ? 'success' : 'warning'}
                      label={t(`dealerShowroom.staffStatus.${item.status}`)}
                    />
                  </View>
                </View>
                {canManage && !isSelf && (
                  <CardContent className="gap-2 p-0">
                    <Pressable
                      onPress={() => toggleRole(item)}
                      accessibilityRole="button"
                      accessibilityLabel={t('dealerShowroom.changeRole')}
                    >
                      <Text variant="caption" className="text-primary">
                        {t('dealerShowroom.changeRole')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setRemoveTarget(item)}
                      accessibilityRole="button"
                      accessibilityLabel={t('common.remove')}
                    >
                      <Text variant="caption" className="text-destructive">
                        {t('common.remove')}
                      </Text>
                    </Pressable>
                  </CardContent>
                )}
              </Card>
            );
          }}
        />
      )}

      <ConfirmationDialog
        visible={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={confirmRemove}
        title={t('dealerShowroom.removeStaffTitle')}
        description={t('dealerShowroom.removeStaffBody', {
          name: removeTarget?.profile_name || t('dealerShowroom.unknownStaffName'),
        })}
        confirmLabel={t('common.remove')}
        destructive
        loading={removeMutation.isPending}
      />
    </Screen>
  );
}
