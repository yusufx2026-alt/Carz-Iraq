import { Stack, useLocalSearchParams } from 'expo-router';
import { Store } from 'lucide-react-native';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function ShowroomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '' }} />
      <PlaceholderScreen
        icon={Store}
        title="Showroom"
        description={`Showroom ${id} details will be built in a later phase.`}
      />
    </>
  );
}
