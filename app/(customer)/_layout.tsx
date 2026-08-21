import { Stack } from 'expo-router';

/**
 * Customer Stack Layout: hosts the 5-tab customer navigator as the root `(tabs)`,
 * alongside modals and detail sub-screens.
 */
export default function CustomerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="cars/[id]" options={{ headerShown: true, title: '' }} />
      <Stack.Screen name="requests/[id]" options={{ headerShown: true }} />
      <Stack.Screen name="requests/create" options={{ headerShown: true }} />
      <Stack.Screen name="showrooms/[id]" options={{ headerShown: true }} />
      <Stack.Screen name="notifications" options={{ headerShown: true, presentation: 'modal' }} />
      <Stack.Screen name="compare" options={{ headerShown: true }} />
      <Stack.Screen name="settings/index" options={{ headerShown: true }} />
    </Stack>
  );
}