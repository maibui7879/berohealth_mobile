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
  ...viewProps
}: ScreenProps) {
  return (
    <SafeAreaView
      {...viewProps}
      edges={edges}
      className="flex-1 bg-[#F6F9F7]"
      style={style}>
      {children}
    </SafeAreaView>
  );
}

