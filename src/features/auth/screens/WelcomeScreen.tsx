import { StyleSheet, Text, View } from 'react-native';
import { HeartPulse } from 'lucide-react-native';
import { Button, colors, radii, spacing } from '../../../components';
import { AuthLayout } from '../../../layouts';
import { useTranslation } from '../../../core/i18n/I18nProvider';

export interface WelcomeScreenProps {
  onContinue: () => void;
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  const { t } = useTranslation();
  return (
    <AuthLayout>
      <View style={styles.content}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <HeartPulse size={58} color={colors.surface} strokeWidth={1.8} />
          </View>
          <Text style={styles.name}>BeroHealth</Text>
          <Text style={styles.description}>
            {t('Chào mừng bạn đến với ứng dụng chăm sóc sức khỏe.')}
          </Text>
        </View>
        <Button
          accessibilityLabel={t('Bắt đầu')}
          fullWidth
          onPress={onContinue}
          size="large"
        >
          {t('Bắt đầu')}
        </Button>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  brand: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing.xl,
  },
  logo: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.primary,
  },
  name: {
    marginTop: spacing.md,
    color: colors.primary,
    fontSize: 32,
    fontWeight: '800',
  },
  description: {
    maxWidth: 280,
    marginTop: spacing.sm,
    color: colors.mutedText,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
});
