import { Link } from 'expo-router';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-background p-8">
      <Text variant="heading">This screen doesn&apos;t exist.</Text>
      <Link href="/" className="text-primary underline">
        Go to home
      </Link>
    </View>
  );
}
