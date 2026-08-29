import { Redirect } from 'expo-router';

export default function OnboardingAuthEntryScreen() {
  return <Redirect href={"/(onboarding)/welcome?slide=3" as any} />;
}
