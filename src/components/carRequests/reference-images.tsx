import { Image } from 'expo-image';
import { ScrollView, View } from 'react-native';

import { getPublicUrl } from '@/lib/storage';

const THUMBNAIL_SIZE = 84;

/**
 * Read-only reference-photo row shown on both the customer's and the
 * matched dealer's request-detail screens -- the same array of storage
 * paths, just two different screens reading it (see
 * app/(customer)/requests/[id].tsx and app/(dealer)/car-requests/[id].tsx).
 */
export function ReferenceImages({ paths }: { paths: string[] }) {
  if (paths.length === 0) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row gap-2">
        {paths.map((path) => (
          <View
            key={path}
            style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
            className="overflow-hidden rounded-md bg-muted"
          >
            <Image
              source={{ uri: getPublicUrl('car-request-images', path) }}
              style={{ flex: 1 }}
              contentFit="cover"
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
