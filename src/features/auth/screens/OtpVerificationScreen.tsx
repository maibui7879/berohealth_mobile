import { useEffect, useRef, useState } from 'react';
import type { ElementRef } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { Alert, Button, colors, spacing } from '../../../components';
import { AuthLayout } from '../../../layouts';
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

export function OtpVerificationScreen({ email, description, onBack, onConfirm, onResend, error, loading = false }: OtpVerificationScreenProps) {
  const { t } = useTranslation();
  const [otp, setOtp] = useState('');
  const [seconds, setSeconds] = useState(60);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<ElementRef<typeof TextInput>>(null);
  const busy = loading || submitting;

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(() => setSeconds(value => value - 1), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const confirm = async () => {
    if (otp.length !== 6 || busy) return;
    Keyboard.dismiss();
    setInternalError(null);
    setSubmitting(true);
    try { await onConfirm(otp); }
    catch (reason) { setInternalError(reason instanceof Error ? reason.message : t('Mã OTP không hợp lệ.')); }
    finally { setSubmitting(false); }
  };

  const resend = async () => {
    if (seconds > 0 || busy) return;
    setInternalError(null); setOtp(''); setSeconds(60);
    try { await onResend(); }
    catch (reason) { setSeconds(0); setInternalError(reason instanceof Error ? reason.message : t('Không thể gửi lại mã OTP.')); }
  };

  return (
    <AuthLayout>
      <View style={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Quay lại')} onPress={onBack} style={styles.backButton}><ChevronLeft color={colors.primary} size={24} /></Pressable>
        <Text style={styles.title}>{t('Xác thực OTP')}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={styles.email}>{email}</Text>
        <Pressable accessibilityLabel={t('Nhập mã xác nhận OTP')} onPress={() => inputRef.current?.focus()} style={styles.otpRow}>
          {Array.from({ length: 6 }, (_, index) => <View key={index} style={[styles.otpBox, otp[index] ? styles.otpBoxFilled : null]}><Text style={styles.otpDigit}>{otp[index] ?? ''}</Text></View>)}
          <TextInput ref={inputRef} accessibilityLabel={t('Mã xác nhận OTP')} autoFocus keyboardType="number-pad" maxLength={6} onChangeText={value => { setInternalError(null); setOtp(value.replace(/\D/g, '')); }} onSubmitEditing={confirm} style={styles.hiddenInput} value={otp} />
        </Pressable>
        {error || internalError ? <Alert message={error ?? internalError ?? ''} style={styles.error} tone="error" /> : null}
        <Button disabled={otp.length !== 6 || busy} fullWidth loading={busy} onPress={confirm} size="large" style={styles.confirmButton}>{t('Xác nhận')}</Button>
        <Pressable accessibilityRole="button" disabled={seconds > 0 || busy} onPress={resend} style={styles.resendButton}><Text style={[styles.resendText, seconds === 0 ? styles.resendActive : null]}>{seconds > 0 ? `${t('Không nhận được mã OTP? Gửi lại')} (${seconds}s)` : t('Gửi lại mã OTP')}</Text></Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 16 }, backButton: { width: 44, height: 44, justifyContent: 'center' }, title: { marginTop: 12, color: colors.primary, fontSize: 28, lineHeight: 34, fontWeight: '700' }, description: { marginTop: 16, color: colors.mutedText, fontSize: 14, lineHeight: 20 }, email: { marginTop: 4, color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '700' }, otpRow: { position: 'relative', flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 32 }, otpBox: { height: 56, flex: 1, maxWidth: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface }, otpBoxFilled: { borderColor: colors.primary, borderWidth: 2 }, otpDigit: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: '700' }, hiddenInput: { position: 'absolute', left: 0, right: 0, height: 56, opacity: 0 }, confirmButton: { marginTop: spacing.lg }, error: { marginTop: 16, marginBottom: 16 }, resendButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }, resendText: { color: colors.mutedText, fontSize: 14, textAlign: 'center' }, resendActive: { color: colors.primary, fontWeight: '700' },
});
