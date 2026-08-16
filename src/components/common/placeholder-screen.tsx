import type { LucideIcon } from 'lucide-react-native';
import { Construction } from 'lucide-react-native';

import { EmptyState } from '@/components/ui/empty-state';

import { Screen } from './screen';

export interface PlaceholderScreenProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

/**
 * Marks a route that exists (navigable, correctly guarded/laid out) but
 * whose real feature isn't built yet -- this phase establishes the routing
 * architecture, not the full app. Every screen using this is a to-do for a
 * later feature phase, tracked in docs/ARCHITECTURE.md.
 */
export function PlaceholderScreen({
  title,
  description = 'This screen will be built in a later phase.',
  icon = Construction,
}: PlaceholderScreenProps) {
  return (
    <Screen>
      <EmptyState icon={icon} title={title} description={description} />
    </Screen>
  );
}
