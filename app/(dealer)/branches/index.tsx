import { Stack } from 'expo-router';
import {
  Building2,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  Plus,
  XCircle,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import {
  useCreateShowroomBranch,
  useShowroomBranches,
  useUpdateShowroomBranch,
} from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { ShowroomBranch } from '@/types/showroom';

const IRAQI_GOVERNORATES = [
  'Baghdad',
  'Erbil',
  'Basra',
  'Sulaymaniyah',
  'Duhok',
  'Kirkuk',
  'Najaf',
  'Karbala',
  'Nineveh',
  'Anbar',
];

export default function DealerBranchesScreen() {
  const { t } = useTranslation();
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const branchesQuery = useShowroomBranches(showroomId);
  const createBranchMutation = useCreateShowroomBranch(showroomId ?? '');
  const updateBranchMutation = useUpdateShowroomBranch(showroomId ?? '');

  const branches = branchesQuery.data ?? [];

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBranch, setEditingBranch] = useState<ShowroomBranch | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [governorate, setGovernorate] = useState('Baghdad');
  const [phone, setPhone] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  const openAddModal = () => {
    setEditingBranch(null);
    setName('');
    setAddressLine('');
    setGovernorate('Baghdad');
    setPhone('');
    setIsPrimary(branches.length === 0);
    setModalVisible(true);
  };

  const openEditModal = (branch: ShowroomBranch) => {
    setEditingBranch(branch);
    setName(branch.name);
    setAddressLine(branch.address_line);
    setGovernorate(branch.governorate);
    setPhone(branch.phone ?? '');
    setIsPrimary(branch.is_primary);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!name.trim() || !addressLine.trim() || !showroomId) {
      toast.error('Validation', 'Please provide branch name and address.');
      return;
    }

    if (editingBranch) {
      updateBranchMutation.mutate(
        {
          branchId: editingBranch.id,
          updates: {
            name: name.trim(),
            address_line: addressLine.trim(),
            governorate,
            phone: phone.trim() || null,
            is_primary: isPrimary,
          },
        },
        {
          onSuccess: () => {
            toast.success(t('common.save'), 'Branch updated successfully.');
            setModalVisible(false);
          },
        },
      );
    } else {
      createBranchMutation.mutate(
        {
          showroom_id: showroomId,
          name: name.trim(),
          address_line: addressLine.trim(),
          governorate,
          phone: phone.trim() || null,
          is_primary: isPrimary,
          working_hours: { days: 'Sat-Thu', hours: '9:00 AM - 8:00 PM' },
          is_active: true,
        },
        {
          onSuccess: () => {
            toast.success(t('common.save'), 'Branch added successfully.');
            setModalVisible(false);
          },
        },
      );
    }
  };

  const toggleBranchActive = (branch: ShowroomBranch) => {
    if (!showroomId) return;
    updateBranchMutation.mutate({
      branchId: branch.id,
      updates: { is_active: !branch.is_active },
    });
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.branchesManagement.title'),
          headerRight: () => (
            <Button
              size="sm"
              onPress={openAddModal}
              className="flex-row items-center gap-1"
            >
              <Plus size={15} color="#FFFFFF" />
              <Text className="text-white font-semibold text-xs">{t('common.save')}</Text>
            </Button>
          ),
        }}
      />

      <View className="flex-1 px-4 pt-3">
        {branchesQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : branches.length === 0 ? (
          <EmptyState
            title={t('dealer.branchesManagement.emptyTitle')}
            description={t('dealer.branchesManagement.emptyDescription')}
            actionLabel={t('dealer.branchesManagement.addBranch')}
            onAction={openAddModal}
          />
        ) : (
          <FlatList
            data={branches}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-16"
            refreshControl={
              <RefreshControl
                refreshing={branchesQuery.isRefetching}
                onRefresh={() => branchesQuery.refetch()}
              />
            }
            renderItem={({ item }) => (
              <Card className="p-4 gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2 flex-1 pr-2">
                    <Building2 size={18} color={primaryColor} />
                    <Text className="font-bold text-base">{item.name}</Text>
                    {item.is_primary && (
                      <Badge variant="default" label={t('dealer.branchesManagement.isPrimary')} />
                    )}
                  </View>
                  <Switch
                    value={item.is_active}
                    onValueChange={() => toggleBranchActive(item)}
                  />
                </View>

                <View className="gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <MapPin size={14} color={mutedColor} />
                    <Text variant="caption">{item.governorate} • {item.address_line}</Text>
                  </View>

                  {item.phone && (
                    <View className="flex-row items-center gap-2">
                      <Phone size={14} color={mutedColor} />
                      <Text variant="caption">{item.phone}</Text>
                    </View>
                  )}
                </View>

                <View className="flex-row items-center justify-end gap-2 pt-2 border-t border-border mt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    label={t('common.edit')}
                    onPress={() => openEditModal(item)}
                  />
                </View>
              </Card>
            )}
          />
        )}
      </View>

      {/* Add / Edit Branch Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-card p-5 gap-4">
            <Text variant="title" className="font-bold">
              {editingBranch ? 'Edit Branch' : t('dealer.branchesManagement.addBranch')}
            </Text>

            <ScrollView className="max-h-[70%] gap-3" showsVerticalScrollIndicator={false}>
              <Input
                label={t('dealer.branchesManagement.branchName')}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Baghdad Main Branch"
              />

              <Input
                label={t('dealer.branchesManagement.addressLine')}
                value={addressLine}
                onChangeText={setAddressLine}
                placeholder="e.g. Arasat Al-Hindia, St. 14"
              />

              <Input
                label={t('dealer.branchesManagement.phone')}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+964 7XX XXX XXXX"
              />

              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('dealer.branchesManagement.governorate')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                  {IRAQI_GOVERNORATES.map((gov) => (
                    <TouchableOpacity
                      key={gov}
                      onPress={() => setGovernorate(gov)}
                      className={`px-3 py-2 rounded-xl border ${
                        governorate === gov ? 'bg-primary border-primary' : 'bg-muted border-border'
                      }`}
                    >
                      <Text className={`text-xs font-semibold ${governorate === gov ? 'text-white' : 'text-foreground'}`}>
                        {gov}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View className="flex-row items-center justify-between p-3 rounded-xl bg-muted/40 mt-1">
                <Text className="font-medium">{t('dealer.branchesManagement.isPrimary')}</Text>
                <Switch value={isPrimary} onValueChange={setIsPrimary} />
              </View>
            </ScrollView>

            <View className="flex-row gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                label={t('common.cancel')}
                onPress={() => setModalVisible(false)}
              />
              <Button
                className="flex-1"
                label={t('common.save')}
                loading={createBranchMutation.isPending || updateBranchMutation.isPending}
                onPress={handleSave}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
