import { Redirect } from 'expo-router';

export default function OnboardingDealerScreen() {
  return <Redirect href={"/(onboarding)/welcome?slide=2" as any} />;
}
