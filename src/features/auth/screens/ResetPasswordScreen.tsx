import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { Alert, Button, TextField, colors, spacing } from '../../../components';
import { AuthLayout } from '../../../layouts';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { authService } from '../services/auth.service';

export function ResetPasswordScreen({
  email,
  otp,
  onBack,
  onDone,
}: {
  email: string;
  otp: string;
  onBack: () => void;
  onDone: () => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (password.length < 6) return setError(t('Mật khẩu phải có ít nhất 6 ký tự.'));
    if (password !== confirmPassword) return setError(t('Mật khẩu xác nhận không khớp.'));
    setLoading(true);
    setError(null);
    try {
      await authService.resetPassword({ email, otp, new_password: password });
      await onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Không thể đặt lại mật khẩu. Vui lòng thử lại.'));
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
          <Text style={styles.title}>{t('Đặt lại mật khẩu')}</Text>
          <TextField label={t('Mật khẩu')} placeholder={t('Ít nhất 6 ký tự')} secureTextEntry value={password} onChangeText={setPassword} containerStyle={styles.field} />
          <TextField label={t('Xác nhận mật khẩu')} placeholder={t('Nhập lại mật khẩu')} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} containerStyle={styles.field} onSubmitEditing={submit} />
          {error ? <Alert message={error} style={styles.error} tone="error" /> : null}
          <Button fullWidth loading={loading} onPress={submit} size="large">
            {t('Xác nhận')}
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
  title: { marginTop: spacing.sm, marginBottom: spacing.xl, color: colors.primary, fontSize: 28, fontWeight: '700' },
  field: { marginBottom: spacing.md },
  error: { marginBottom: spacing.md },
});
