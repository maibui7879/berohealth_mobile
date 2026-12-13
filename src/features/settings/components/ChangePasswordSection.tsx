import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Alert, Button, Card, TextField, colors, spacing } from '../../../components';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { authService } from '../../auth/services/auth.service';

export function ChangePasswordSection({ onChanged }: { onChanged: () => void }) {
  const { t } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!currentPassword || newPassword.length < 6) {
      setError(t('Mật khẩu mới phải có ít nhất 6 ký tự.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('Mật khẩu xác nhận không khớp.'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authService.changePassword({ current_password: currentPassword, new_password: newPassword });
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Không thể đổi mật khẩu. Vui lòng thử lại.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>{t('Đổi mật khẩu')}</Text>
      <TextField label={t('Mật khẩu hiện tại')} placeholder={t('Nhập mật khẩu hiện tại')} secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} />
      <TextField label={t('Mật khẩu mới')} placeholder={t('Nhập mật khẩu mới')} secureTextEntry value={newPassword} onChangeText={setNewPassword} />
      <TextField label={t('Xác nhận mật khẩu')} placeholder={t('Nhập lại mật khẩu mới')} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
      {error ? <Alert message={error} tone="error" /> : null}
      <Button fullWidth loading={loading} onPress={submit}>{t('Đổi mật khẩu')}</Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  title: { color: colors.text, fontSize: 16, fontWeight: '800' },
});
