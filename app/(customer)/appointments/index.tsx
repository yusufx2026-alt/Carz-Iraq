<<<<<<< HEAD
import { Redirect } from 'expo-router';
import React from 'react';
=======
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl } from 'react-native';

import { AppointmentCard } from '@/components/appointments/appointment-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AppointmentStatus } from '@/constants/statuses';
import { useMyAppointments } from '@/features/appointments/useAppointments';
import { useAuth } from '@/features/auth/useAuth';
import { useThemeColor } from '@/hooks/useThemeColor';

type ListTab = 'upcoming' | 'past';

const UPCOMING_STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'RESCHEDULED'];
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

/**
 * Appointments have been permanently removed from Carz Iraq in favor of
 * direct customer <-> dealer chat negotiation and reverse car requests.
 */
export default function CustomerAppointmentsScreen() {
<<<<<<< HEAD
  return <Redirect href="/(customer)/(tabs)/requests" />;
=======
  const { t } = useTranslation();
  const { userId } = useAuth();
  const [tab, setTab] = useState<ListTab>('upcoming');
  const appointmentsQuery = useMyAppointments(userId);
  const primary = useThemeColor('primary');

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('nav.appointments') }} />

      <Tabs
        value={tab}
        defaultValue="upcoming"
        onValueChange={(value) => setTab(value as ListTab)}
        className="mb-3"
      >
        <TabsList>
          <TabsTrigger value="upcoming" label={t('appointment.list.upcoming')} />
          <TabsTrigger value="past" label={t('appointment.list.past')} />
        </TabsList>
      </Tabs>

      <QueryBoundary
        query={appointmentsQuery}
        isEmpty={(appointments) => appointments.length === 0}
        emptyTitle={t('emptyStates.appointments.title')}
        emptyDescription={t('emptyStates.appointments.description')}
      >
        {(appointments) => {
          const filtered = appointments.filter((appointment) =>
            tab === 'upcoming'
              ? UPCOMING_STATUSES.includes(appointment.status)
              : !UPCOMING_STATUSES.includes(appointment.status),
          );

          if (filtered.length === 0) {
            return <EmptyState title={t('emptyStates.generic.title')} />;
          }

          return (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              contentContainerClassName="gap-3 px-4 pb-6"
              refreshControl={
                <RefreshControl
                  refreshing={appointmentsQuery.isRefetching}
                  onRefresh={() => void appointmentsQuery.refetch()}
                  tintColor={primary}
                />
              }
              renderItem={({ item }) => (
                <AppointmentCard
                  appointment={item}
                  vehicleTitle={item.car_title}
                  showroomName={item.showroom_name}
                  onPress={() => router.push(`/(customer)/appointments/${item.id}`)}
                />
              )}
            />
          );
        }}
      </QueryBoundary>
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
