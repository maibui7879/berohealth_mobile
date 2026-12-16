import { StyleSheet, View } from 'react-native';
import { spacing } from './theme';
import { AppModal } from './AppModal';
import { Button, type ButtonVariant } from './Button';
import { useTranslation } from '../core/i18n/I18nProvider';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  loading?: boolean;
  dismissOnBackdrop?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant = 'primary',
  loading = false,
  dismissOnBackdrop = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const resolvedConfirmLabel = confirmLabel ?? t('Xác nhận');
  const resolvedCancelLabel = cancelLabel ?? t('Hủy');
  return (
    <AppModal
      description={description}
      dismissOnBackdrop={dismissOnBackdrop}
      footer={
        <View style={styles.actions}>
          <Button
            disabled={loading}
            onPress={onCancel}
            style={styles.action}
            variant="outline"
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            loading={loading}
            onPress={onConfirm}
            style={styles.action}
            variant={confirmVariant}
          >
            {resolvedConfirmLabel}
          </Button>
        </View>
      }
      onRequestClose={onCancel}
      title={title}
      visible={visible}
    >
      {null}
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
});
