import { router, Stack } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import {
  useActiveShowroomId,
  useCanManageShowroom,
} from '@/features/dealerContext/useDealerContext';
import { useAllShowroomBranches, useSetBranchActive } from '@/features/showrooms/useShowrooms';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function ShowroomBranchesScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const branchesQuery = useAllShowroomBranches(activeShowroomId ?? '');
  const canManageQuery = useCanManageShowroom(activeShowroomId);
  const setActiveMutation = useSetBranchActive(activeShowroomId ?? '');
  const canManage = !!canManageQuery.data;
  const primary = useThemeColor('primary');

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('showroom.branches'),
          headerRight: canManage
            ? () => (
                <Pressable
                  onPress={() => router.push('/(dealer)/showroom/branches/create' as any)}
                  accessibilityRole="button"
                  accessibilityLabel={t('dealerShowroom.addBranch')}
                >
                  <Plus size={22} />
                </Pressable>
              )
            : undefined,
        }}
      />

      {branchesQuery.isPending ? (
        <LoadingState />
      ) : branchesQuery.isError ? (
        <ErrorState error={branchesQuery.error} onRetry={() => void branchesQuery.refetch()} />
      ) : (branchesQuery.data ?? []).length === 0 ? (
        <EmptyState
          title={t('dealerShowroom.noBranchesTitle')}
          actionLabel={canManage ? t('dealerShowroom.addBranch') : undefined}
          onAction={canManage ? () => router.push('/(dealer)/showroom/branches/create' as any) : undefined}
        />
      ) : (
        <FlatList
          data={branchesQuery.data}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          refreshControl={
            <RefreshControl
              refreshing={branchesQuery.isRefetching}
              onRefresh={() => void branchesQuery.refetch()}
              tintColor={primary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                canManage && router.push(`/(dealer)/showroom/branches/${item.id}/edit` as any)
              }
              accessibilityRole="button"
              disabled={!canManage}
            >
              <Card>
                <CardContent className="gap-1.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text variant="label">{item.name}</Text>
                    <View className="flex-row items-center gap-2">
                      {item.is_primary && (
                        <Badge variant="secondary" label={t('dealerShowroom.primary')} />
                      )}
                      {canManage && (
                        <Switch
                          value={item.is_active}
                          onValueChange={(value) =>
                            setActiveMutation.mutate({ branchId: item.id, isActive: value })
                          }
                          accessibilityLabel={t('dealerShowroom.branchActive')}
                        />
                      )}
                    </View>
                  </View>
                  <Text variant="caption">
                    {t(`governorates.${item.governorate}`, item.governorate)} — {item.address_line}
                  </Text>
                  {!item.is_active && (
                    <Badge variant="destructive" label={t('dealerShowroom.branchInactive')} />
                  )}
                </CardContent>
              </Card>
            </Pressable>
          )}
        />
      )}

      {!branchesQuery.isPending && (branchesQuery.data ?? []).length > 0 && canManage && (
        <Button
          variant="outline"
          label={t('dealerShowroom.addBranch')}
          onPress={() => router.push('/(dealer)/showroom/branches/create' as any)}
          className="mt-3"
        />
      )}
    </Screen>
  );
}
