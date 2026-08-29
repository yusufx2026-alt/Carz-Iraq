import { Redirect } from 'expo-router';

/** Redirects to the 4-screen onboarding flow in app/(onboarding)/welcome.tsx */
export default function WelcomeScreen() {
  return <Redirect href={"/(onboarding)/welcome" as any} />;
}
