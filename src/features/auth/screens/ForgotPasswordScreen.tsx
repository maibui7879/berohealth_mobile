import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { Alert, Button, TextField, colors, spacing } from '../../../components';
import { AuthLayout } from '../../../layouts';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { authService } from '../services/auth.service';

export function ForgotPasswordScreen({
  onBack,
  onOtpRequested,
}: {
  onBack: () => void;
  onOtpRequested: (email: string) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t('Email không đúng định dạng.'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authService.requestPasswordReset({ email: cleanEmail });
      await onOtpRequested(cleanEmail);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Không thể gửi mã OTP. Vui lòng thử lại.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" accessibilityLabel={t('Quay lại')} onPress={onBack} style={styles.backButton}>
            <ChevronLeft color={colors.primary} size={24} />
          </Pressable>
          <Text style={styles.title}>{t('Quên mật khẩu')}</Text>
          <Text style={styles.description}>{t('Nhập email để đặt lại mật khẩu')}</Text>
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            containerStyle={styles.field}
            editable={!loading}
            keyboardType="email-address"
            label={t('Email')}
            placeholder={t('Nhập email của bạn')}
            value={email}
            onChangeText={setEmail}
          />
          {error ? <Alert message={error} style={styles.error} tone="error" /> : null}
          <Button fullWidth loading={loading} onPress={submit} size="large" style={styles.submitButton}>
            {t('Tiếp tục')}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  keyboard: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  backButton: { width: 44, height: 44, justifyContent: 'center' },
  title: { marginTop: spacing.sm, color: colors.primary, fontSize: 28, fontWeight: '700' },
  description: { marginTop: spacing.md, color: colors.mutedText, fontSize: 15 },
  field: { marginTop: spacing.xl },
  submitButton: { marginTop: spacing.lg },
  error: { marginTop: spacing.md, marginBottom: spacing.md },
});
