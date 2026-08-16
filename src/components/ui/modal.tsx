import { Modal as RNModal, Pressable, View, type ModalProps as RNModalProps } from 'react-native';

import { cn } from '@/utils/cn';

export interface ModalProps extends Pick<RNModalProps, 'visible' | 'animationType'> {
  onClose: () => void;
  children: React.ReactNode;
  contentClassName?: string;
  /** Tapping the backdrop dismisses the modal. Set false for confirmation dialogs that must be explicitly acknowledged. */
  dismissOnBackdropPress?: boolean;
}

/** Base overlay primitive: centered content over a dimmed backdrop. Dialog/BottomSheet build on this. */
export function Modal({
  visible,
  onClose,
  children,
  animationType = 'fade',
  contentClassName,
  dismissOnBackdropPress = true,
}: ModalProps) {
  return (
    <RNModal
      visible={visible}
      transparent
      animationType={animationType}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 p-6"
        onPress={dismissOnBackdropPress ? onClose : undefined}
      >
        {/* Stop the backdrop's onPress from firing when tapping inside the content itself. */}
        <Pressable onPress={(event) => event.stopPropagation()} className="w-full">
          <View className={cn('rounded-lg bg-card p-5', contentClassName)}>{children}</View>
        </Pressable>
      </Pressable>
    </RNModal>
  );
}
