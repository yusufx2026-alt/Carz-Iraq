import { Stack } from 'expo-router';

/**
 * Dealer Stack Layout: hosts the 5-tab dealer navigator as root `(tabs)`,
 * alongside modal sub-screens for Showroom, Branches, Staff, Appointments,
 * Subscription, Billing, Analytics, Notifications, and Vehicle CRUD.
 */
export default function DealerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="cars/[id]" options={{ headerShown: true, title: '' }} />
      <Stack.Screen name="cars/create" options={{ headerShown: true, title: 'Add Vehicle' }} />
      <Stack.Screen name="car-requests/[id]" options={{ headerShown: true }} />
      <Stack.Screen name="showroom/index" options={{ headerShown: true }} />
      <Stack.Screen name="branches/index" options={{ headerShown: true }} />
      <Stack.Screen name="subscription/index" options={{ headerShown: true }} />
      <Stack.Screen name="billing/index" options={{ headerShown: true }} />
      <Stack.Screen name="analytics/index" options={{ headerShown: true }} />
      <Stack.Screen name="notifications" options={{ headerShown: true, presentation: 'modal' }} />
      <Stack.Screen name="settings/index" options={{ headerShown: true }} />
    </Stack>
  );
}
