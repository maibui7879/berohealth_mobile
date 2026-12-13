import { useEffect, useRef, useState } from 'react';
import type { ElementRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../../../components';
import { AuthLayout } from '../../../layouts';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { BrandLogo } from '../components/BrandLogo';

export interface SplashScreenProps {
  onFinished: () => void;
  onLogoLayout?: (layout: { x: number; y: number; width: number; height: number }) => void;
  isExiting?: boolean;
  hideLogo?: boolean;
  active?: boolean;
}

export function SplashScreen({ onFinished, onLogoLayout, isExiting = false, hideLogo = false, active = true }: SplashScreenProps) {
  const { t } = useTranslation();
  const runtimeProcess = (globalThis as typeof globalThis & { process?: { env?: { NODE_ENV?: string } } }).process;
  const isTest = runtimeProcess?.env?.NODE_ENV === 'test';
  const useNativeDriver = !isTest;
  const logoScale = useRef(new Animated.Value(isExiting ? 1 : 0.86)).current;
  const logoOpacity = useRef(new Animated.Value(isExiting ? 1 : 0)).current;
  const copyOpacity = useRef(new Animated.Value(isExiting ? 1 : 0)).current;
  const copyTranslateY = useRef(new Animated.Value(isExiting ? 0 : 10)).current;
  const progress = useRef(new Animated.Value(isExiting ? 1 : 0)).current;
  const exitProgress = useRef(new Animated.Value(0)).current;
  const entranceAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const entranceStarted = useRef(false);
  const logoFrameRef = useRef<ElementRef<typeof View>>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (isTest) return;
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [isTest]);

  useEffect(() => {
    if (isExiting || entranceStarted.current) return;
    entranceStarted.current = true;

    if (isTest || reduceMotion) {
      logoScale.setValue(1);
      logoOpacity.setValue(1);
      copyOpacity.setValue(1);
      copyTranslateY.setValue(0);
      progress.setValue(1);
      const timer = setTimeout(onFinished, 1800);
      return () => clearTimeout(timer);
    }

    const entrance = Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, damping: 15, stiffness: 150, mass: 0.8, useNativeDriver }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver }),
      Animated.timing(copyOpacity, { toValue: 1, duration: 360, delay: 180, easing: Easing.out(Easing.cubic), useNativeDriver }),
      Animated.timing(copyTranslateY, { toValue: 0, duration: 360, delay: 180, easing: Easing.out(Easing.cubic), useNativeDriver }),
      Animated.timing(progress, { toValue: 1, duration: 1500, delay: 160, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]);
    entranceAnimation.current = entrance;
    entrance.start();
    const timer = setTimeout(onFinished, 1800);
    return () => {
      clearTimeout(timer);
      entrance.stop();
      entranceAnimation.current = null;
    };
  }, [copyOpacity, copyTranslateY, isExiting, isTest, logoOpacity, logoScale, onFinished, progress, reduceMotion, useNativeDriver]);

  useEffect(() => {
    if (!isExiting) return;
    entranceAnimation.current?.stop();
    Animated.timing(exitProgress, {
      toValue: 1,
      duration: 360,
      easing: Easing.in(Easing.cubic),
      useNativeDriver,
    }).start();
  }, [exitProgress, isExiting, useNativeDriver]);

  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const reportLogoLayout = () => {
    requestAnimationFrame(() => {
      logoFrameRef.current?.measureInWindow((x, y, width, height) => {
        onLogoLayout?.({ x, y, width, height });
      });
    });
  };

  if (!active) return null;

  return (
    <AuthLayout>
      <View style={styles.content}>
        <View />
        <Animated.View
          style={[
            styles.hero,
            {
              opacity: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [
                { translateY: copyTranslateY },
                { translateY: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) },
              ],
            },
          ]}
        >
          <View ref={logoFrameRef} onLayout={reportLogoLayout} style={styles.logoWrap}>
            <Animated.View style={{ opacity: hideLogo ? 0 : logoOpacity, transform: [{ scale: logoScale }] }}>
              <BrandLogo size={112} />
            </Animated.View>
          </View>
          <Text style={styles.name}>BeroHealth</Text>
        </Animated.View>
        <Animated.View
          style={[
            styles.footer,
            {
              opacity: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [{ translateY: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }],
            },
          ]}
        >
          <View style={styles.progressTrack}><Animated.View style={[styles.progressFill, { width: progressWidth }]} /></View>
          <Text style={styles.loadingLabel}>{t('Đang chuẩn bị không gian của bạn')}</Text>
        </Animated.View>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: 32, paddingBottom: 32 },
  hero: { alignItems: 'center', marginTop: -32 },
  logoWrap: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 22, color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  footer: { width: '100%', alignItems: 'center', gap: spacing.sm },
  progressTrack: { width: 118, height: 3, overflow: 'hidden', borderRadius: radii.round, backgroundColor: colors.border },
  progressFill: { height: '100%', borderRadius: radii.round, backgroundColor: colors.primary },
  loadingLabel: { color: colors.mutedText, fontSize: 12 },
});
