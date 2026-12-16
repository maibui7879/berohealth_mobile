import type { PropsWithChildren } from 'react';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import { colors } from './theme';

export interface ScreenProps
  extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}

export function Screen({
  children,
  edges = ['top', 'right', 'bottom', 'left'],
  style,
  className,
  ...viewProps
}: ScreenProps) {
  return (
    <SafeAreaView
      {...viewProps}
      edges={edges}
      className={`${className ?? ''} flex-1`}
      style={[{ backgroundColor: colors.background }, style]}
    >
      {children}
    </SafeAreaView>
  );
}
