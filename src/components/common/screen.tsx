import { View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/utils/cn';

export interface ScreenProps extends ViewProps {
  edges?: Edge[];
  scrollable?: boolean;
}

/**
 * Root wrapper every route screen renders instead of a bare View, so safe-area
 * handling and background color stay consistent. The top edge is always
 * excluded here -- the root layout's own SafeAreaView (app/_layout.tsx) is the
 * single place that applies it, so every screen keeps only its bottom/side
 * insets instead of double-padding the status bar area.
 */
export function Screen({ edges = ['top', 'bottom'], className, children, ...props }: ScreenProps) {
  const ownEdges = edges.filter((edge) => edge !== 'top');
  return (
    <SafeAreaView edges={ownEdges} className={cn('flex-1 bg-background', className)} {...props}>
      <View className="flex-1 px-4">{children}</View>
    </SafeAreaView>
  );
}
