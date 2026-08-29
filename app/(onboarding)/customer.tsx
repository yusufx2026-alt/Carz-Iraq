import { Redirect } from 'expo-router';

export default function OnboardingCustomerScreen() {
  return <Redirect href={"/(onboarding)/welcome?slide=1" as any} />;
}
