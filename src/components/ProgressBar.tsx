import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii } from './theme';

export interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  trackColor?: string;
  height?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  value,
  max = 100,
  color = colors.primary,
  trackColor = colors.track,
  height = 8,
  accessibilityLabel = 'Tiến độ',
  style,
}: ProgressBarProps) {
  const ratio =
    Number.isFinite(value) && Number.isFinite(max) && max > 0
      ? Math.min(1, Math.max(0, value / max))
      : 0;
  const percentage = Math.round(ratio * 100);

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percentage }}
      style={[
        styles.track,
        { backgroundColor: trackColor, height },
        style,
      ]}>
      <View
        style={[
          styles.fill,
          { backgroundColor: color, width: `${percentage}%` },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    borderRadius: radii.round,
  },
  fill: {
    height: '100%',
    borderRadius: radii.round,
  },
});
