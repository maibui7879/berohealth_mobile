import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import {
  Alert,
  Button,
  Form,
  TextField,
  colors,
  spacing,
} from '../../../components';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { authService } from '../services/auth.service';
import { BrandLogo } from '../components/BrandLogo';
import { AuthLayout } from '../../../layouts';
import { useGoogleLogin } from '../hooks/useGoogleLogin';
import type { RegisterRequestOtpInput } from '../../../core/services';

const GOOGLE_AUTH_ENABLED = true;

export interface RegisterScreenProps {
  onOtpRequested?: (input: RegisterRequestOtpInput) => void | Promise<void>;
  onGoogleRegistered?: () => void | Promise<void>;
  onBackToLogin?: () => void;
}

export function RegisterScreen({
  onOtpRequested,
  onGoogleRegistered,
  onBackToLogin,
}: RegisterScreenProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle, loading: googleLoading, error: googleError } = useGoogleLogin();
  const busy = loading || googleLoading;

  const handleRegister = async () => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError(t('Vui lòng nhập họ và tên.'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t('Email không đúng định dạng.'));
      return;
    }
    if (password.length < 6) {
      setError(t('Mật khẩu phải có ít nhất 6 ký tự.'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('Mật khẩu xác nhận không khớp.'));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const input = {
        full_name: cleanName,
        email: cleanEmail,
        password,
      } satisfies RegisterRequestOtpInput;
      await authService.requestRegistrationOtp(input);
      await onOtpRequested?.(input);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Đăng ký thất bại. Vui lòng thử lại.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    const tokens = await signInWithGoogle();
    if (tokens) await onGoogleRegistered?.();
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
            <Pressable
              accessibilityLabel={t('Về đăng nhập')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onBackToLogin}
              style={styles.backButton}
            >
              <ChevronLeft color={colors.primary} size={21} strokeWidth={2.4} />
              <Text style={styles.backText}>{t('Về đăng nhập')}</Text>
            </Pressable>

            <BrandLogo size={52} style={styles.brandMark} />
            <Text style={styles.title}>{t('Tạo tài khoản')}</Text>
            <Text style={styles.subtitle}>{t('Bắt đầu hành trình chăm sóc sức khỏe cùng BeroHealth.')}</Text>

            <Form style={styles.form}>
              <TextField
                autoCapitalize="words"
                editable={!busy}
                label={t('Họ và tên')}
                placeholder={t('Nhập họ và tên của bạn')}
                value={fullName}
                onChangeText={setFullName}
              />
              <TextField
                autoCapitalize="none"
                autoComplete="email"
                editable={!busy}
                keyboardType="email-address"
                label={t('Email')}
                placeholder={t('Nhập email của bạn')}
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
              />
              <TextField
                autoCapitalize="none"
                autoComplete="password"
                editable={!busy}
                label={t('Mật khẩu')}
                placeholder={t('Ít nhất 6 ký tự')}
                secureTextEntry
                textContentType="newPassword"
                value={password}
                onChangeText={setPassword}
              />
              <TextField
                autoCapitalize="none"
                editable={!busy}
                label={t('Xác nhận mật khẩu')}
                placeholder={t('Nhập lại mật khẩu')}
                secureTextEntry
                textContentType="newPassword"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onSubmitEditing={handleRegister}
              />
            </Form>

            {error || googleError ? (
              <Alert
                accessibilityLabel={t('Lỗi đăng ký')}
                message={error ?? googleError ?? ''}
                style={styles.error}
                tone="error"
              />
            ) : null}

            <Button
              disabled={busy}
              fullWidth
              loading={loading}
              onPress={handleRegister}
              size="large"
              style={styles.registerButton}
            >
              {t('Đăng ký')}
            </Button>

            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>{t('Hoặc đăng ký với')}</Text>
              <View style={styles.separatorLine} />
            </View>
            <Button
              disabled={!GOOGLE_AUTH_ENABLED || busy}
              fullWidth
              loading={googleLoading}
              onPress={handleGoogleRegister}
              size="large"
              variant="outline"
            >
              Google
            </Button>
            {!GOOGLE_AUTH_ENABLED ? (
              <Alert
                message="Đăng ký bằng Google tạm thời không khả dụng. Vui lòng dùng email và mật khẩu."
                style={styles.error}
                tone="warning"
              />
            ) : null}
          </View>

          <Text style={styles.legalCopy}>
            {t('Bằng cách đăng ký, bạn đồng ý với các điều khoản sử dụng của BeroHealth.')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  keyboard: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  brandMark: { marginTop: spacing.lg, marginBottom: spacing.md },
  title: { color: colors.primary, fontSize: 28, fontWeight: '700' },
  subtitle: { maxWidth: 320, marginTop: spacing.sm, color: colors.mutedText, fontSize: 14, lineHeight: 20 },
  form: { gap: spacing.md, marginTop: spacing.lg },
  error: { marginTop: spacing.md, marginBottom: spacing.md },
  registerButton: { marginTop: spacing.md },
  separator: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.md },
  separatorLine: { height: StyleSheet.hairlineWidth, flex: 1, backgroundColor: colors.border },
  separatorText: { color: colors.mutedText, fontSize: 13 },
  legalCopy: { paddingHorizontal: spacing.sm, color: colors.mutedText, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
