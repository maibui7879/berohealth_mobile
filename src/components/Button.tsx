import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'text' | 'danger';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  children,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  className,
  ...pressableProps
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const variantClass = {
    primary: 'border-[#226B4D] bg-[#226B4D]',
    secondary: 'border-[#EEF6F0] bg-[#EEF6F0]',
    outline: 'border-[#226B4D] bg-white',
    text: 'border-transparent bg-transparent',
    danger: 'border-[#B42318] bg-[#B42318]',
  }[variant];
  const textClass = variant === 'primary' || variant === 'danger' ? 'text-white' : 'text-[#226B4D]';
  const sizeClass = size === 'small' ? 'min-h-9 px-4' : size === 'large' ? 'min-h-[54px] px-6' : 'min-h-12 px-4';

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      disabled={isDisabled}
      className={`${className ?? ''} ${fullWidth ? 'self-stretch' : ''} items-center justify-center rounded-[14px] border ${variantClass} ${sizeClass} ${isDisabled ? 'opacity-55' : ''}`}
      style={style}>
      {loading ? <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colors.surface : colors.primary} /> : <Text className={`text-center font-semibold ${size === 'small' ? 'text-sm' : 'text-base'} ${textClass}`}>{children}</Text>}
    </Pressable>
  );
}
