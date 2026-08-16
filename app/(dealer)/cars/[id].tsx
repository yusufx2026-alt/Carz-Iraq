import { Stack, useLocalSearchParams } from 'expo-router';
import { Car } from 'lucide-react-native';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerCarDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '' }} />
      <PlaceholderScreen
        icon={Car}
        title="Listing details"
        description={`Management view for listing ${id}.`}
      />
    </>
  );
}
