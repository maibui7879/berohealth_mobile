import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

export type CardPadding = 'none' | 'small' | 'medium' | 'large';
export type CardTone = 'surface' | 'muted';

export interface CardProps extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  padding?: CardPadding;
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, padding = 'medium', tone = 'surface', style, className, ...viewProps }: CardProps) {
  const paddingClass = { none: 'p-0', small: 'p-2', medium: 'p-4', large: 'p-6' }[padding];
  return (
    <View {...viewProps} className={`${className ?? ''} rounded-[14px] border border-[#E3E7E3] ${tone === 'muted' ? 'bg-[#F8FAF8]' : 'bg-white'} ${paddingClass}`} style={style}>
      {children}
    </View>
  );
}
