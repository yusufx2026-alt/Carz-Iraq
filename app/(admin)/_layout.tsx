import { Stack } from 'expo-router';

import { useHeaderScreenOptions } from '@/hooks/useHeaderScreenOptions';

/**
 * Role gating lives in app/_layout.tsx's Stack.Protected; this is a plain
 * layout. Mobile admin is a lightweight moderation surface for on-the-go
 * review (ADMIN and SUPER_ADMIN both land here for now). The long-term home
 * for full platform administration is the planned Electron desktop app --
 * see docs/ARCHITECTURE.md "Two-client backend architecture" -- which the
 * same RLS-gated Supabase backend already supports without any schema
 * changes.
 */
export default function AdminLayout() {
  const headerScreenOptions = useHeaderScreenOptions();
  return <Stack screenOptions={{ headerShown: true, ...headerScreenOptions }} />;
}
