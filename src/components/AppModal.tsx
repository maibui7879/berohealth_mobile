import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ModalProps,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Card } from './Card';
import { colors, spacing, typography, layout, radii } from './theme';
import { useTranslation } from '../core/i18n/I18nProvider';

export interface AppModalProps {
  visible: boolean;
  title?: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  animationType?: ModalProps['animationType'];
  dismissOnBackdrop?: boolean;
  onRequestClose: () => void;
}

export function AppModal({
  visible,
  title,
  description,
  children,
  footer,
  animationType = 'fade',
  dismissOnBackdrop = true,
  onRequestClose,
}: AppModalProps) {
  const { t } = useTranslation();
  return (
    <Modal
      animationType={animationType}
      onRequestClose={onRequestClose}
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        {dismissOnBackdrop ? (
          <Pressable
            accessibilityLabel={t('Đóng hộp thoại')}
            accessibilityRole="button"
            onPress={onRequestClose}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View pointerEvents="none" style={StyleSheet.absoluteFill} />
        )}
        <Card
          accessibilityViewIsModal
          accessibilityLabel={title}
          style={styles.dialog}
        >
          {(title || description) && (
            <View style={styles.header}>
              <View style={styles.headerContent}>
                {title ? <Text style={styles.title}>{title}</Text> : null}
                {description ? (
                  <Text style={styles.description}>{description}</Text>
                ) : null}
              </View>
              <Pressable
                accessibilityLabel={t('Đóng hộp thoại')}
                accessibilityRole="button"
                hitSlop={8}
                onPress={onRequestClose}
                style={styles.closeButton}
              >
                <X size={20} color={colors.mutedText} strokeWidth={2} />
              </Pressable>
            </View>
          )}
          {children ? (
            <ScrollView
              bounces={false}
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : null}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  headerContent: {
    flex: 1,
    gap: spacing.xs,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginTop: -spacing.xs,
    marginRight: -spacing.xs,
    borderRadius: radii.lg,
  },
  title: {
    color: colors.text,
    ...typography.headlineLg,
  },
  description: {
    color: colors.mutedText,
    ...typography.bodyMd,
  },
  body: {
    gap: spacing.md,
  },
  footer: {
    gap: spacing.sm,
  },
});
