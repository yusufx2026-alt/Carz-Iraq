import { Stack } from 'expo-router';

import { useAuth } from '@/features/auth/useAuth';
import { useNotificationsRealtime } from '@/features/notifications/useNotificationsRealtime';

/**
<<<<<<< HEAD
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
=======
 * Role gating lives in app/_layout.tsx's Stack.Protected; this is a plain
 * layout. That gate (like this whole route tree) is a UX convenience, not
 * the security boundary -- the real boundary is Supabase RLS, which a
 * dealer/admin session can't read customer data through regardless of what
 * screens the client lets them navigate to.
 *
 * The notifications Realtime subscription is mounted here (once for the
 * whole customer app, alive across every tab/screen), not inside the
 * Notification Center screen itself -- a notification can arrive while the
 * user is looking at anything, and the header bell badge needs live counts
 * even when that screen was never opened this session.
 */
export default function CustomerLayout() {
  const { userId } = useAuth();
  useNotificationsRealtime(userId);

  return <Stack screenOptions={{ headerShown: false }} />;
}
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
