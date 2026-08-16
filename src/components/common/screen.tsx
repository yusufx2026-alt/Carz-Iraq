import { View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/utils/cn';

export interface ScreenProps extends ViewProps {
  edges?: Edge[];
  scrollable?: boolean;
}

/** Root wrapper every route screen renders instead of a bare View, so safe-area handling and background color stay consistent. */
export function Screen({ edges = ['top', 'bottom'], className, children, ...props }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className={cn('flex-1 bg-background', className)} {...props}>
      <View className="flex-1 px-4">{children}</View>
    </SafeAreaView>
  );
}
