import { Stack } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function CreateCarScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'New listing' }} />
      <PlaceholderScreen
        icon={Plus}
        title="Create a listing"
        description="The car listing form (with Zod validation) will be built in a later phase."
      />
    </>
  );
}
