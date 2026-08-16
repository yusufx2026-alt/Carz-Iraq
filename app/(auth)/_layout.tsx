import { Stack } from 'expo-router';

/** Auth-vs-not gating lives in app/_layout.tsx's Stack.Protected; this is a plain layout. */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
