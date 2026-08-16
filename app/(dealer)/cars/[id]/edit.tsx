import { Stack, useLocalSearchParams } from 'expo-router';
import { Pencil } from 'lucide-react-native';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function EditCarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Edit listing' }} />
      <PlaceholderScreen
        icon={Pencil}
        title="Edit listing"
        description={`Edit form for listing ${id} will be built in a later phase.`}
      />
    </>
  );
}
