import { Stack } from 'expo-router';

/** Role gating lives in app/_layout.tsx's Stack.Protected; this is a plain layout. */
export default function DealerLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
