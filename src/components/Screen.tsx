import type { PropsWithChildren } from 'react';
import {
  SafeAreaView,
  type Edge,
} from 'react-native-safe-area-context';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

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
      className={`${className ?? ''} flex-1 bg-[#F8FAF8]`}
      style={style}>
      {children}
    </SafeAreaView>
  );
}

