import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { Alert, Button, colors } from '../../../components';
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
    <AuthLayout>
      <View className="flex-1 px-6 pt-4">
        <Pressable accessibilityRole="button" accessibilityLabel={t('Quay lại')} onPress={onBack} className="h-11 w-11 justify-center">
          <ChevronLeft color={colors.primary} size={24} />
        </Pressable>
        <Text className="mt-2 text-[28px] font-bold text-[#226B4D]">{t('Xác thực OTP')}</Text>
        <Text className="mt-4 text-sm leading-5 text-[#667085]">{description}</Text>
        <Text className="mt-1 text-sm font-bold text-[#24312B]">{email}</Text>

        <Pressable onPress={() => inputRef.current?.focus()} className="relative mt-8 flex-row justify-between">
          {Array.from({ length: 6 }, (_, index) => (
            <View key={index} className={`h-14 w-11 items-center justify-center rounded-[14px] border bg-white ${otp[index] ? 'border-[#226B4D]' : 'border-[#E3E7E3]'}`}>
              <Text className="text-[22px] font-bold text-[#24312B]">{otp[index] ?? ''}</Text>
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
            className="absolute h-px w-px opacity-0"
            value={otp}
          />
        </Pressable>

        {error ? <Alert message={error} className="mb-4 mt-4" tone="error" /> : null}
        <Button disabled={otp.length !== 6 || loading} fullWidth loading={loading} onPress={() => { Keyboard.dismiss(); void onConfirm(otp); }} size="large">
          {t('Xác nhận')}
        </Button>
        <Pressable accessibilityRole="button" disabled={seconds > 0 || loading} onPress={() => void resend()} className="items-center py-4">
          <Text className={`text-sm ${seconds === 0 ? 'font-bold text-[#226B4D]' : 'text-[#667085]'}`}>
            {seconds > 0 ? `${t('Không nhận được mã OTP? Gửi lại')} (${seconds}s)` : t('Gửi lại mã OTP')}
          </Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}
