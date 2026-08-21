import { useTranslation } from 'react-i18next';

import { Button } from './button';
import { Dialog } from './dialog';

export interface ConfirmationDialogProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
}

/** The styled counterpart to Alert.alert()'s two-button confirm pattern, built on the existing Dialog primitive so every "are you sure?" in the app looks the same and is themeable/RTL-correct, unlike the OS-native alert. */
export function ConfirmationDialog({
  visible,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  destructive = false,
  loading = false,
}: ConfirmationDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button
            variant="outline"
            label={t('common.cancel')}
            onPress={onClose}
            disabled={loading}
          />
          <Button
            variant={destructive ? 'destructive' : 'default'}
            label={confirmLabel}
            onPress={onConfirm}
            loading={loading}
          />
        </>
      }
    />
  );
}
