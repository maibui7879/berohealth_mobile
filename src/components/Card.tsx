import type { PropsWithChildren } from 'react';
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { colors, radii, surfaces } from './theme';

export type CardPadding = 'none' | 'small' | 'medium' | 'large';
export type CardTone = 'surface' | 'muted';

export interface CardProps extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  padding?: CardPadding;
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  padding = 'medium',
  tone = 'surface',
  style,
  className,
  ...viewProps
}: CardProps) {
  const paddingClass = {
    none: 'p-0',
    small: 'p-ui-sm',
    medium: 'p-ui-md',
    large: 'p-ui-lg',
  }[padding];
  return (
    <View
      {...viewProps}
      className={`${className ?? ''} ${paddingClass}`}
      style={[
        surfaces.card,
        {
          borderRadius: radii.md,
          backgroundColor:
            tone === 'muted' ? colors.background : colors.surface,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
