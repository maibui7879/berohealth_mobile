import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../../components';

export function BrandLogo({
  size = 112,
  style,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const crossWidth = size * 0.48;
  const crossThickness = size * 0.134;
  const dotSize = size * 0.098;

  return (
    <View
      accessible
      accessibilityLabel="BeroHealth"
      style={[styles.logo, { width: size, height: size, borderRadius: size / 2 }, style]}
    >
      <View style={[styles.cross, { width: crossWidth, height: crossThickness, borderRadius: crossThickness / 2 }]} />
      <View style={[styles.cross, { width: crossThickness, height: crossWidth, borderRadius: crossThickness / 2 }]} />
      <View style={[styles.dot, { width: dotSize, height: dotSize, borderRadius: dotSize / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  cross: { position: 'absolute', backgroundColor: colors.surface },
  dot: { position: 'absolute', backgroundColor: colors.primary },
});
