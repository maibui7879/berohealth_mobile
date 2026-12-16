import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  type ModalProps,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Card } from './Card';
import { colors } from './theme';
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
      <View className="flex-1 justify-center items-center p-ui-md bg-[rgba(15,23,42,0.48)]">
        {dismissOnBackdrop ? (
          <Pressable
            accessibilityLabel={t('Đóng hộp thoại')}
            accessibilityRole="button"
            onPress={onRequestClose}
            className="absolute inset-0"
          />
        ) : (
          <View pointerEvents="none" className="absolute inset-0" />
        )}
        <Card
          accessibilityViewIsModal
          accessibilityLabel={title}
          padding="large"
          className="w-full max-w-[480px] max-h-[90%] gap-ui-md bg-brand-surface"
        >
          {(title || description) && (
            <View className="flex-row items-start gap-ui-sm">
              <View className="flex-1 gap-ui-xs">
                {title ? (
                  <Text className="text-ui-headlineLg text-brand-text">
                    {title}
                  </Text>
                ) : null}
                {description ? (
                  <Text className="text-ui-bodyMd text-brand-mutedText">
                    {description}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityLabel={t('Đóng hộp thoại')}
                accessibilityRole="button"
                hitSlop={8}
                onPress={onRequestClose}
                className="items-center justify-center w-ui-minTouchTarget h-ui-minTouchTarget -mt-ui-xs -mr-ui-xs rounded-ui-lg"
              >
                <X size={20} color={colors.mutedText} strokeWidth={2} />
              </Pressable>
            </View>
          )}
          {children ? (
            <ScrollView
              bounces={false}
              contentContainerClassName="gap-ui-md"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : null}
          {footer ? <View className="gap-ui-sm">{footer}</View> : null}
        </Card>
      </View>
    </Modal>
  );
}
