import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { Brand } from '@/types/catalog';

export interface BrandCardProps {
  // A Pick, not the full Brand row: popular_brands() (the Home "Popular
  // Brands" section's data source) returns only these fields, not a full
  // catalog row -- and this card never reads anything beyond them anyway.
  brand: Pick<Brand, 'id' | 'name' | 'slug' | 'logo_url'>;
  onPress?: () => void;
}

/** brands.logo_url is an external URL when present (brands aren't in any Supabase Storage bucket -- they're seeded reference data, not user-uploaded), so it's used as-is, never through getPublicUrl(). Falls back to initials, matching Avatar's own fallback pattern, since no seed data has logos populated yet. */
export function BrandCard({ brand, onPress }: BrandCardProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={brand.name}>
      <View className="w-24 items-center gap-2 rounded-2xl border border-border bg-card p-4">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
          {brand.logo_url ? (
            <Image
              source={{ uri: brand.logo_url }}
              style={{ width: 32, height: 32 }}
              contentFit="contain"
            />
          ) : (
            <Text className="text-base font-bold text-secondary-foreground">
              {brand.name.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>
        <Text variant="caption" numberOfLines={1} className="text-center">
          {brand.name}
        </Text>
      </View>
    </Pressable>
  );
}
