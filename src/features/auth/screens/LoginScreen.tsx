import { useRef, useState } from 'react';
import type { ElementRef } from 'react';
import {
  Alert as NativeAlert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import {
  Alert,
  Button,
  Form,
  TextField,
  colors,
  spacing,
} from '../../../components';
import { useEmailLogin } from '../hooks/useEmailLogin';
import { useGoogleLogin } from '../hooks/useGoogleLogin';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { BrandLogo } from '../components/BrandLogo';
import { AuthLayout } from '../../../layouts';

const GOOGLE_AUTH_ENABLED = true;

export interface LoginScreenProps {
  onAuthenticated?: () => void | Promise<void>;
  onForgotPassword?: () => void;
  onRegister?: () => void;
  transition?: Animated.Value;
  hideLogoDuringMorph?: boolean;
  onLogoLayout?: (layout: { x: number; y: number; width: number; height: number }) => void;
}

export function LoginScreen({
  onAuthenticated,
  onForgotPassword,
  onRegister,
  transition: _transition,
  hideLogoDuringMorph = false,
  onLogoLayout,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const logoFrameRef = useRef<ElementRef<typeof View>>(null);
  const { t } = useTranslation();
  const { login, loading, error } = useEmailLogin();
  const {
    signInWithGoogle,
    loading: googleLoading,
    error: googleError,
  } = useGoogleLogin();
  const isLoading = loading || googleLoading;
  const reportLogoLayout = () => {
    requestAnimationFrame(() => {
      logoFrameRef.current?.measureInWindow((x, y, width, height) => {
        onLogoLayout?.({ x, y, width, height });
      });
    });
  };

  const handleLogin = async () => {
    const tokens = await login(email, password);
    if (tokens) onAuthenticated?.();
  };

  const handleGoogleLogin = async () => {
    const tokens = await signInWithGoogle();
    if (tokens) onAuthenticated?.();
  };

  return (
    <AuthLayout>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            <View style={styles.brandHeader}>
              <View ref={logoFrameRef} onLayout={reportLogoLayout} style={styles.logoFrame}>
                <Animated.View style={{ opacity: hideLogoDuringMorph ? 0 : 1 }}>
                  <BrandLogo size={52} style={styles.brandMark} />
                </Animated.View>
              </View>
              <Text style={styles.brandName}>BeroHealth</Text>
            </View>
            <Text style={styles.title}>{t('Đăng nhập')}</Text>

            <Form style={styles.form}>
              <TextField
                autoCapitalize="none"
                autoComplete="email"
                editable={!isLoading}
                keyboardType="email-address"
                label={t('Email')}
                placeholder={t('Nhập email của bạn')}
                returnKeyType="next"
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
              />
              <TextField
                autoCapitalize="none"
                autoComplete="password"
                editable={!isLoading}
                label={t('Mật khẩu')}
                placeholder={t('Nhập mật khẩu của bạn')}
                returnKeyType="go"
                secureTextEntry
                textContentType="password"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
              />
            </Form>

            <Pressable
              accessibilityRole="button"
              onPress={
                onForgotPassword ??
                (() =>
                  NativeAlert.alert(
                    t('Quên mật khẩu'),
                    t('Quy trình đặt lại mật khẩu sẽ được triển khai tiếp.'),
                  ))
              }
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>{t('Quên mật khẩu?')}</Text>
            </Pressable>

            {error ? (
              <Alert
                accessibilityLabel={t('Lỗi đăng nhập')}
                message={error}
                style={styles.error}
                tone="error"
              />
            ) : null}

            <Button
              accessibilityLabel={t('Đăng nhập')}
              disabled={isLoading}
              fullWidth
              loading={loading}
              onPress={handleLogin}
              size="large"
            >
              {t('Đăng nhập')}
            </Button>

            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>
                {t('Đăng nhập nhanh với')}
              </Text>
              <View style={styles.separatorLine} />
            </View>

            <Button
              accessibilityLabel={t('Tiếp tục với Google')}
              disabled={!GOOGLE_AUTH_ENABLED || isLoading}
              fullWidth
              loading={googleLoading}
              onPress={handleGoogleLogin}
              size="large"
              variant="outline"
            >
              Google
            </Button>
            {!GOOGLE_AUTH_ENABLED ? (
              <Alert
                message="Đăng nhập Google tạm thời không khả dụng. Vui lòng dùng email và mật khẩu."
                style={styles.error}
                tone="warning"
              />
            ) : null}
            {googleError ? (
              <Alert
                accessibilityLabel={t('Lỗi đăng nhập Google')}
                message={googleError}
                style={styles.error}
                tone="error"
              />
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={
              onRegister ??
              (() =>
                NativeAlert.alert(
                  t('Đăng ký'),
                  t('Màn hình đăng ký sẽ được triển khai tiếp.'),
                ))
            }
            style={styles.registerButton}
          >
            <View style={styles.registerText}>
              <Text style={styles.registerCopy}>
                {t('Bạn chưa có tài khoản? ')}
              </Text>
              <Text style={styles.registerLink}>{t('Đăng ký ngay')}</Text>
              <ArrowRight size={16} color={colors.primary} strokeWidth={2.5} />
            </View>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 56,
    paddingBottom: spacing.lg,
  },
  title: {
    marginBottom: 40,
    color: colors.primary,
    fontSize: 28,
    fontWeight: '700',
  },
  brandMark: {
    marginBottom: 0,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  logoFrame: {
    width: 52,
    height: 52,
    alignSelf: 'flex-start',
  },
  brandName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  form: {
    gap: spacing.md,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.md,
  },
  forgotText: {
    color: colors.mutedText,
    fontSize: 14,
  },
  error: {
    marginBottom: spacing.md,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  separatorLine: {
    height: StyleSheet.hairlineWidth,
    flex: 1,
    backgroundColor: colors.border,
  },
  separatorText: {
    color: colors.mutedText,
    fontSize: 13,
  },
  registerButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  registerText: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 3,
  },
  registerCopy: {
    color: colors.mutedText,
    fontSize: 14,
  },
  registerLink: {
    color: colors.primary,
    fontWeight: '700',
  },
});
