import { Text, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { CircleCheck, CircleX, Info, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { Button } from './Button';
import { colors } from './theme';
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
  info: { background: 'bg-[#EFF6FF]', border: 'border-[#BFDBFE]', text: 'text-[#1E40AF]', icon: '#1E40AF' },
  success: { background: 'bg-[#EEF6F0]', border: 'border-[#E3E7E3]', text: 'text-[#226B4D]', icon: colors.primary },
  warning: { background: 'bg-[#FFFAEB]', border: 'border-[#FEC84B]', text: 'text-[#854D0E]', icon: '#854D0E' },
  error: { background: 'bg-[#FEF3F2]', border: 'border-[#FDA29B]', text: 'text-[#B42318]', icon: colors.danger },
} as const;
const icons: Record<AlertTone, LucideIcon> = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleX };

export function Alert({ message, title, tone = 'info', onDismiss, style, className, ...viewProps }: AlertProps) {
  const { t } = useTranslation();
  const palette = tones[tone];
  const ToneIcon = icons[tone];
  return (
    <View {...viewProps} accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'} className={`${className ?? ''} flex-row items-center gap-2 rounded-[14px] border p-4 ${palette.background} ${palette.border}`} style={style}>
      <ToneIcon size={20} color={palette.icon} strokeWidth={2} />
      <View className="flex-1 gap-1">
        {title ? <Text className={`text-sm font-bold ${palette.text}`}>{title}</Text> : null}
        <Text className={`text-sm leading-5 ${palette.text}`}>{message}</Text>
      </View>
      {onDismiss ? <Button accessibilityLabel={t('Đóng thông báo')} onPress={onDismiss} size="small" variant="text">{t('Đóng')}</Button> : null}
    </View>
  );
}
