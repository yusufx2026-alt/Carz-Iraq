import { Stack } from 'expo-router';

/**
 * Role gating lives in app/_layout.tsx's Stack.Protected; this is a plain
 * layout. That gate (like this whole route tree) is a UX convenience, not
 * the security boundary -- the real boundary is Supabase RLS, which a
 * dealer/admin session can't read customer data through regardless of what
 * screens the client lets them navigate to.
 */
export default function CustomerLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
