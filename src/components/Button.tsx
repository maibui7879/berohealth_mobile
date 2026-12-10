import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from './theme';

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

const variantStyles = {
  primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    textColor: colors.surface,
    indicatorColor: colors.surface,
  },
  secondary: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryTint,
    textColor: colors.primary,
    indicatorColor: colors.primary,
  },
  outline: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    textColor: colors.primary,
    indicatorColor: colors.primary,
  },
  text: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    textColor: colors.primary,
    indicatorColor: colors.primary,
  },
  danger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
    textColor: colors.surface,
    indicatorColor: colors.surface,
  },
} as const;

const sizeStyles = {
  small: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
  medium: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  large: {
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
  },
} as const;

export function Button({
  children,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  ...pressableProps
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const colorsForVariant = variantStyles[variant];

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        {
          backgroundColor: colorsForVariant.backgroundColor,
          borderColor: colorsForVariant.borderColor,
        },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={colorsForVariant.indicatorColor} />
      ) : (
        <Text
          style={[
            styles.label,
            { color: colorsForVariant.textColor, fontSize: sizeStyles[size].fontSize },
          ]}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  label: {
    fontWeight: '600',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.82,
  },
});
