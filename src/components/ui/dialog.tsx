import { View } from 'react-native';

import { Modal, type ModalProps } from './modal';
import { Text } from './text';

export interface DialogProps extends Omit<ModalProps, 'children' | 'contentClassName'> {
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

/** Centered title/description/actions dialog -- for confirmations, not full forms (use BottomSheet or a route for those). */
export function Dialog({ title, description, children, footer, ...modalProps }: DialogProps) {
  return (
    <Modal {...modalProps} contentClassName="gap-3">
      <View className="gap-1">
        <Text variant="heading">{title}</Text>
        {description && <Text variant="caption">{description}</Text>}
      </View>
      {children}
      {footer && <View className="mt-2 flex-row justify-end gap-2">{footer}</View>}
    </Modal>
  );
}
