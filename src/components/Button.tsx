import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from './theme';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'text'
  | 'danger';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps
  extends Omit<PressableProps, 'children' | 'style'> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  startIcon?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  labelNumberOfLines?: number;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  children,
  variant = 'primary',
  size = 'medium',
  startIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  labelNumberOfLines,
  style,
  className,
  ...pressableProps
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const variantClass = {
    primary: 'bg-brand-primary active:bg-brand-primaryPressed',
    secondary: 'bg-brand-primaryTint',
    outline: 'border border-brand-border bg-brand-surface',
    text: 'bg-transparent',
    danger: 'bg-brand-danger',
  }[variant];
  const textClass =
    variant === 'primary'
      ? 'text-brand-onPrimary'
      : variant === 'danger'
      ? 'text-brand-onDanger'
      : 'text-brand-primary';
  const textColor =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'danger'
      ? colors.onDanger
      : colors.primary;
  const sizeClass =
    size === 'small'
      ? 'min-h-ui-minTouchTarget px-ui-md'
      : size === 'large'
      ? 'min-h-ui-buttonLargeHeight px-ui-lg'
      : 'min-h-ui-buttonMediumHeight px-ui-md';

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      accessibilityLabel={
        pressableProps.accessibilityLabel ??
        (typeof children === 'string' ? children : undefined)
      }
      disabled={isDisabled}
      accessibilityState={{
        ...pressableProps.accessibilityState,
        disabled: isDisabled,
        busy: loading,
      }}
      className={`${
        fullWidth ? 'self-stretch' : ''
      } min-w-ui-minTouchTarget items-center justify-center py-ui-sm ${
        size === 'small' ? 'rounded-ui-sm' : 'rounded-ui-md'
      } ${variantClass} ${sizeClass} ${isDisabled ? 'opacity-[0.55]' : ''} ${
        className ?? ''
      }`}
      style={style}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View
          pointerEvents="none"
          className="max-w-full flex-row items-center justify-center gap-ui-xs"
        >
          {startIcon}
          <Text
            numberOfLines={labelNumberOfLines}
            ellipsizeMode="tail"
            className={`shrink text-center text-ui-labelLg ${textClass}`}
          >
            {children}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
