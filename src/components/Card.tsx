import type { PropsWithChildren } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from './theme';

export type CardPadding = 'none' | 'small' | 'medium' | 'large';
export type CardTone = 'surface' | 'muted';

export interface CardProps
  extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  padding?: CardPadding;
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
}

const paddingStyles = {
  none: { padding: 0 },
  small: { padding: spacing.sm },
  medium: { padding: spacing.md },
  large: { padding: spacing.lg },
} as const;

export function Card({
  children,
  padding = 'medium',
  tone = 'surface',
  style,
  ...viewProps
}: CardProps) {
  return (
    <View
      {...viewProps}
      style={[
        styles.base,
        paddingStyles[padding],
        tone === 'muted' && styles.muted,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  muted: {
    backgroundColor: colors.background,
  },
});
