import {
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
import {
  borders,
  colors,
  radii,
  spacing,
  statusColors,
  typography,
} from './theme';
import { useTranslation } from '../core/i18n/I18nProvider';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';
export interface AlertProps extends Omit<ViewProps, 'style'> {
  message: string;
  title?: string;
  tone?: AlertTone;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

const tones = {
  info: {
    background: statusColors.infoBackground,
    border: statusColors.infoBorder,
    text: statusColors.infoText,
    icon: statusColors.infoText,
  },
  success: {
    background: colors.primaryTint,
    border: colors.border,
    text: colors.primary,
    icon: colors.primary,
  },
  warning: {
    background: statusColors.warningBackground,
    border: statusColors.warningBorder,
    text: statusColors.warningText,
    icon: statusColors.warningText,
  },
  error: {
    background: colors.dangerTint,
    border: statusColors.errorBorder,
    text: colors.danger,
    icon: colors.danger,
  },
} as const;
const icons: Record<AlertTone, LucideIcon> = {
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
  className,
  ...viewProps
}: AlertProps) {
  const { t } = useTranslation();
  const palette = tones[tone];
  const ToneIcon = icons[tone];
  return (
    <View
      {...viewProps}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      className={`${className ?? ''} flex-row items-center`}
      style={[
        {
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radii.md,
          borderWidth: borders.thin,
          backgroundColor: palette.background,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <ToneIcon size={20} color={palette.icon} strokeWidth={2} />
      <View className="flex-1" style={{ gap: spacing.xs }}>
        {title ? (
          <Text style={[typography.titleMd, { color: palette.text }]}>
            {title}
          </Text>
        ) : null}
        <Text style={[typography.bodyMd, { color: palette.text }]}>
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
