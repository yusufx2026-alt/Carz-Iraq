import { useEffect, useState } from 'react';
import { Animated, Dimensions, Modal as RNModal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/utils/cn';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  contentClassName?: string;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

/**
 * RNModal's `visible` prop is all-or-nothing (the native modal disappears
 * the instant it flips to false), so the slide-down close animation is
 * tracked separately via `isMounted`: we keep the modal mounted until the
 * closing Animated.timing actually finishes, then unmount it.
 *
 * `isMounted` is set to true by adjusting state during render (comparing
 * against `prevVisible`, React's documented pattern for this) rather than
 * in a useEffect, so opening isn't delayed by an extra render pass. Setting
 * it back to false happens in the animation's completion callback, which
 * fires asynchronously after the effect -- not synchronously within it.
 */
export function BottomSheet({ visible, onClose, children, contentClassName }: BottomSheetProps) {
  const [isMounted, setIsMounted] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [translateY] = useState(() => new Animated.Value(visible ? 0 : SCREEN_HEIGHT));
  const insets = useSafeAreaInsets();

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setIsMounted(true);
  }

  useEffect(() => {
    if (visible) {
      Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    } else {
      Animated.timing(translateY, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setIsMounted(false);
      });
    }
  }, [visible, translateY]);

  return (
    <RNModal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <Pressable onPress={(event) => event.stopPropagation()}>
            <View
              className={cn('rounded-t-xl bg-card p-5', contentClassName)}
              style={{ paddingBottom: insets.bottom + 16 }}
            >
              <View className="mb-3 h-1 w-10 self-center rounded-full bg-border" />
              {children}
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </RNModal>
  );
}
