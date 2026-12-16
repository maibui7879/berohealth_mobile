import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { borders, colors, layout, radii, typography } from './theme';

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
  const backgroundColor = {
    primary: colors.primary,
    secondary: colors.primaryTint,
    outline: colors.surface,
    text: 'transparent',
    danger: colors.danger,
  }[variant];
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
      className={`${className ?? ''} ${
        fullWidth ? 'self-stretch' : ''
      } items-center justify-center ${sizeClass}`}
      style={({ pressed }) => [
        {
          minWidth: layout.minTouchTarget,
          borderRadius: size === 'small' ? radii.sm : radii.md,
          borderWidth: variant === 'outline' ? borders.thin : 0,
          borderColor: colors.border,
          backgroundColor:
            pressed && variant === 'primary'
              ? colors.primaryPressed
              : backgroundColor,
          opacity: isDisabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text
          className="text-center"
          style={[typography.labelLg, { color: textColor }]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
}
