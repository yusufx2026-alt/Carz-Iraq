import { useEffect, useState } from 'react';
import { Animated, type ViewProps } from 'react-native';

import { cn } from '@/utils/cn';

export function Skeleton({ className, style, ...props }: ViewProps) {
  // useState's lazy initializer (not useRef().current) so the Animated.Value
  // is created exactly once without reading a ref during render.
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      className={cn('rounded-md bg-muted', className)}
      style={[{ opacity }, style]}
      accessibilityLabel="Loading"
      {...props}
    />
  );
}
