import { Image, type ImageStyle, type StyleProp } from 'react-native';

export function BrandLogo({
  size = 112,
  style,
}: {
  size?: number;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      accessible
      accessibilityLabel="BeroHealth"
      resizeMode="contain"
      source={require('../../../assets/Logo.png')}
      style={[{ width: size, height: size }, style]}
    />
  );
}
