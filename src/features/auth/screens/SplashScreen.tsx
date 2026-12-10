import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Screen, colors, radii, spacing } from '../../../components';
import { useTranslation } from '../../../core/i18n/I18nProvider';

export interface SplashScreenProps {
  onFinished: () => void;
}

export function SplashScreen({ onFinished }: SplashScreenProps) {
  const { t } = useTranslation();
  const runtimeProcess = (
    globalThis as typeof globalThis & {
      process?: { env?: { NODE_ENV?: string } };
    }
  ).process;
  const isTest = runtimeProcess?.env?.NODE_ENV === 'test';
  const useNativeDriver = !isTest;
  const logoScale = useRef(new Animated.Value(0.72)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ringOne = useRef(new Animated.Value(0)).current;
  const ringTwo = useRef(new Animated.Value(0)).current;
  const orbitRotation = useRef(new Animated.Value(0)).current;
  const loadingProgress = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (isTest) return;
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [isTest]);

  useEffect(() => {
    if (isTest || reduceMotion) {
      const timer = setTimeout(onFinished, 3000);
      return () => clearTimeout(timer);
    }

    const entrance = Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        damping: 13,
        stiffness: 130,
        mass: 0.8,
        useNativeDriver,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.timing(ringOne, {
        toValue: 1,
        duration: 900,
        delay: 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.timing(ringTwo, {
        toValue: 1,
        duration: 1200,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.timing(loadingProgress, {
        toValue: 1,
        duration: 2600,
        delay: 250,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
    ]);
    const orbit = Animated.loop(
      Animated.timing(orbitRotation, {
        toValue: 1,
        duration: 4200,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );

    entrance.start();
    orbit.start();
    const timer = setTimeout(onFinished, 3000);
    return () => {
      clearTimeout(timer);
      entrance.stop();
      orbit.stop();
    };
  }, [
    isTest,
    logoOpacity,
    logoScale,
    loadingProgress,
    onFinished,
    orbitRotation,
    reduceMotion,
    ringOne,
    ringTwo,
  ]);

  const ringOneScale = ringOne.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1.28],
  });
  const ringTwoScale = ringTwo.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 1.55],
  });
  const ringOneOpacity = ringOne.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 0.8, 0],
  });
  const ringTwoOpacity = ringTwo.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0, 0.45, 0],
  });
  const orbitSpin = orbitRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const progressWidth = loadingProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Screen style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.brandStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              styles.ringOne,
              { opacity: ringOneOpacity, transform: [{ scale: ringOneScale }] },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              styles.ringTwo,
              { opacity: ringTwoOpacity, transform: [{ scale: ringTwoScale }] },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.orbit, { transform: [{ rotate: orbitSpin }] }]}
          />
          <Animated.View
            style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}
          >
            <View style={styles.logo}>
              <View style={styles.logoCrossHorizontal} />
              <View style={styles.logoCrossVertical} />
              <View style={styles.logoDot} />
            </View>
          </Animated.View>
        </View>
        <View style={styles.copy}>
          <Text style={styles.name}>BeroHealth</Text>
        </View>
        <View style={styles.loadingArea}>
          <View style={styles.loadingTrack}>
            <Animated.View
              style={[styles.loadingFill, { width: progressWidth }]}
            />
          </View>
          <Text style={styles.loadingLabel}>
            {t('Đang chuẩn bị không gian của bạn')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 88,
    paddingBottom: 42,
  },
  brandStage: {
    width: 240,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
    elevation: 8,
  },
  logoCrossHorizontal: {
    position: 'absolute',
    width: 54,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  logoCrossVertical: {
    position: 'absolute',
    width: 15,
    height: 54,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  logoDot: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: radii.round,
    backgroundColor: colors.primary,
  },
  pulseRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderWidth: 1,
    borderRadius: radii.round,
  },
  ringOne: { borderColor: colors.primary },
  ringTwo: { borderColor: colors.border },
  orbit: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    borderTopColor: colors.primary,
    borderRightColor: 'transparent',
  },
  copy: { alignItems: 'center', marginTop: -28 },
  name: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  loadingArea: { width: '100%', alignItems: 'center', gap: spacing.sm },
  loadingTrack: {
    width: 154,
    height: 4,
    overflow: 'hidden',
    borderRadius: radii.round,
    backgroundColor: colors.border,
  },
  loadingFill: {
    height: '100%',
    borderRadius: radii.round,
    backgroundColor: colors.primary,
  },
  loadingLabel: { color: colors.mutedText, fontSize: 12 },
});
