import type { PropsWithChildren } from 'react';
import {
  SafeAreaView,
  type Edge,
} from 'react-native-safe-area-context';
import {
  StyleSheet,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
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
  ...viewProps
}: ScreenProps) {
  return (
    <SafeAreaView
      {...viewProps}
      edges={edges}
      style={[styles.container, style]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
