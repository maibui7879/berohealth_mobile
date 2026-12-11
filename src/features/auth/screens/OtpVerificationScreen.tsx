import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { Alert, Button, Screen, colors, radii, spacing } from '../../../components';
import { useTranslation } from '../../../core/i18n/I18nProvider';

export interface OtpVerificationScreenProps {
  email: string;
  description: string;
  onBack: () => void;
  onConfirm: (otp: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  error?: string | null;
  loading?: boolean;
}

export function OtpVerificationScreen({
  email,
  description,
  onBack,
  onConfirm,
  onResend,
  error,
  loading = false,
}: OtpVerificationScreenProps) {
  const { t } = useTranslation();
  const [otp, setOtp] = useState('');
  const [seconds, setSeconds] = useState(60);
  const inputRef = useRef<{ focus: () => void } | null>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(() => setSeconds(value => value - 1), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const resend = async () => {
    if (seconds > 0 || loading) return;
    setOtp('');
    setSeconds(60);
    await onResend();
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Quay lại')} onPress={onBack} style={styles.backButton}>
          <ChevronLeft color={colors.primary} size={24} />
        </Pressable>
        <Text style={styles.title}>{t('Xác thực OTP')}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={styles.email}>{email}</Text>

        <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpRow}>
          {Array.from({ length: 6 }, (_, index) => (
            <View key={index} style={[styles.otpBox, otp[index] && styles.otpBoxFilled]}>
              <Text style={styles.otpText}>{otp[index] ?? ''}</Text>
            </View>
          ))}
          <TextInput
            ref={inputRef as never}
            accessibilityLabel={t('Mã xác nhận OTP')}
            autoFocus
            keyboardType="number-pad"
            maxLength={6}
            onChangeText={value => setOtp(value.replace(/\D/g, ''))}
            onSubmitEditing={() => {
              if (otp.length === 6) void onConfirm(otp);
            }}
            style={styles.hiddenInput}
            value={otp}
          />
        </Pressable>

        {error ? <Alert message={error} style={styles.error} tone="error" /> : null}
        <Button disabled={otp.length !== 6 || loading} fullWidth loading={loading} onPress={() => { Keyboard.dismiss(); void onConfirm(otp); }} size="large">
          {t('Xác nhận')}
        </Button>
        <Pressable accessibilityRole="button" disabled={seconds > 0 || loading} onPress={() => void resend()} style={styles.resendButton}>
          <Text style={[styles.resendText, seconds === 0 && styles.resendActive]}>
            {seconds > 0 ? `${t('Không nhận được mã OTP? Gửi lại')} (${seconds}s)` : t('Gửi lại mã OTP')}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  backButton: { width: 44, height: 44, justifyContent: 'center' },
  title: { marginTop: spacing.sm, color: colors.primary, fontSize: 28, fontWeight: '700' },
  description: { marginTop: spacing.md, color: colors.mutedText, fontSize: 14, lineHeight: 20 },
  email: { marginTop: spacing.xs, color: colors.text, fontSize: 14, fontWeight: '700' },
  otpRow: { position: 'relative', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl },
  otpBox: { width: 44, height: 56, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.surface },
  otpBoxFilled: { borderColor: colors.primary },
  otpText: { color: colors.text, fontSize: 22, fontWeight: '700' },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  error: { marginTop: spacing.md, marginBottom: spacing.md },
  resendButton: { alignItems: 'center', paddingVertical: spacing.md },
  resendText: { color: colors.mutedText, fontSize: 14 },
  resendActive: { color: colors.primary, fontWeight: '700' },
});
