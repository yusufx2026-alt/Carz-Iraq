<<<<<<< HEAD
import { Redirect } from 'expo-router';

export default function DealerAppointmentsTabScreen() {
  return <Redirect href="/(dealer)/(tabs)/dashboard" />;
=======
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { AppointmentCard } from '@/components/appointments/appointment-card';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { useShowroomAppointments } from '@/features/appointments/useAppointments';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import type { AppointmentWithCustomer } from '@/services/appointments.service';
import { toLocalDateString } from '@/utils/time';

type AppointmentTab = 'pending' | 'today' | 'upcoming' | 'completed' | 'cancelled';
const TABS: AppointmentTab[] = ['pending', 'today', 'upcoming', 'completed', 'cancelled'];

function tabForAppointment(appointment: AppointmentWithCustomer, todayStr: string): AppointmentTab {
  if (appointment.status === 'PENDING') return 'pending';
  if (appointment.status === 'COMPLETED' || appointment.status === 'NO_SHOW') return 'completed';
  if (appointment.status === 'CANCELLED' || appointment.status === 'DECLINED') return 'cancelled';
  const day = toLocalDateString(new Date(appointment.scheduled_for));
  return day <= todayStr ? 'today' : 'upcoming';
}

export default function DealerAppointmentsScreen() {
  const { t } = useTranslation();
  const showroomIdsQuery = useMyShowroomIds();
  const [tab, setTab] = useState<AppointmentTab>('pending');
  const appointmentsQuery = useShowroomAppointments(showroomIdsQuery.data ?? []);

  const todayStr = toLocalDateString(new Date());
  const appointments = appointmentsQuery.data ?? [];
  const filtered = appointments.filter(
    (appointment) => tabForAppointment(appointment, todayStr) === tab,
  );

  return (
    <Screen edges={['top', 'bottom']}>
      <Text variant="title" className="pb-3">
        {t('nav.appointments')}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
        <View className="flex-row gap-2">
          {TABS.map((value) => (
            <Pressable
              key={value}
              onPress={() => setTab(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === value }}
            >
              <Badge
                variant={tab === value ? 'default' : 'secondary'}
                label={t(`dealerAppointments.tabs.${value}`)}
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {appointmentsQuery.isPending ? (
        <LoadingState />
      ) : appointmentsQuery.isError ? (
        <ErrorState
          error={appointmentsQuery.error}
          onRetry={() => void appointmentsQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('emptyStates.appointments.title')}
          description={t('emptyStates.appointments.description')}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          refreshControl={
            <RefreshControl
              refreshing={appointmentsQuery.isRefetching}
              onRefresh={() => void appointmentsQuery.refetch()}
            />
          }
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              vehicleTitle={item.car_title}
              customerName={item.customer_name}
              onPress={() => router.push(`/(dealer)/appointments/${item.id}`)}
            />
          )}
        />
      )}
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
