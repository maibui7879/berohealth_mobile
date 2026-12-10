import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import {
  CircleCheck,
  CircleX,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { Button } from './Button';
import { colors, radii, spacing } from './theme';
import { useTranslation } from '../core/i18n/I18nProvider';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends Omit<ViewProps, 'style'> {
  message: string;
  title?: string;
  tone?: AlertTone;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

const toneStyles = {
  info: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    textColor: '#1E40AF',
  },
  success: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.border,
    textColor: colors.primary,
  },
  warning: {
    backgroundColor: '#FFFAEB',
    borderColor: '#FEC84B',
    textColor: '#854D0E',
  },
  error: {
    backgroundColor: colors.dangerTint,
    borderColor: '#FDA29B',
    textColor: colors.danger,
  },
} as const;

const toneIcons: Record<AlertTone, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
};

export function Alert({
  message,
  title,
  tone = 'info',
  onDismiss,
  style,
  ...viewProps
}: AlertProps) {
  const { t } = useTranslation();
  const toneStyle = toneStyles[tone];
  const ToneIcon = toneIcons[tone];

  return (
    <View
      {...viewProps}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={[
        styles.container,
        {
          backgroundColor: toneStyle.backgroundColor,
          borderColor: toneStyle.borderColor,
        },
        style,
      ]}
    >
      <ToneIcon size={20} color={toneStyle.textColor} strokeWidth={2} />
      <View style={styles.content}>
        {title ? (
          <Text style={[styles.title, { color: toneStyle.textColor }]}>
            {title}
          </Text>
        ) : null}
        <Text style={[styles.message, { color: toneStyle.textColor }]}>
          {message}
        </Text>
      </View>
      {onDismiss ? (
        <Button
          accessibilityLabel={t('Đóng thông báo')}
          onPress={onDismiss}
          size="small"
          variant="text"
        >
          {t('Đóng')}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
});
