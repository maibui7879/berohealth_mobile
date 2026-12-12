import './global.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button, colors } from './src/components';
import { AuthProvider, useAuth } from './src/core/auth';
import { I18nProvider, useTranslation } from './src/core/i18n/I18nProvider';
import { sessionService } from './src/core/services';
import type { CurrentUser, OnboardingContext, RegisterRequestOtpInput } from './src/core/services';
import { ResumeSessionModal } from './src/features/auth/components/ResumeSessionModal';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { OtpVerificationScreen } from './src/features/auth/screens/OtpVerificationScreen';
import { ForgotPasswordScreen } from './src/features/auth/screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from './src/features/auth/screens/ResetPasswordScreen';
import { authService } from './src/features/auth/services/auth.service';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { OnboardingScreen } from './src/features/onboarding/screens/OnboardingScreen';
import { MainLayout } from './src/navigation/MainLayout';
import { TOKEN_KEYS } from './src/core/config';
import { tokenStorage } from './src/core/api/token-storage';

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function requiresOnboarding(context: OnboardingContext): boolean {
  return (
    !context.consent.accepted ||
    Object.values(context.onboarding.missing_fields).some(
      fields => fields && fields.length > 0,
    )
  );
}

function App() {
  return (
    <AuthProvider>
      <I18nProvider>
        <SafeAreaProvider>
          <StatusBar barStyle="dark-content" />
          <AppContent />
        </SafeAreaProvider>
      </I18nProvider>
    </AuthProvider>
  );
}

function AppContent() {
  const { logout, restoreSession, user } = useAuth();
  const { setLocale, t } = useTranslation();
  const [screen, setScreen] = useState<
    | 'splash'
    | 'checking'
    | 'login'
    | 'register'
    | 'registerOtp'
    | 'forgotPassword'
    | 'forgotOtp'
    | 'resetPassword'
    | 'resume'
    | 'onboarding'
    | 'setup-error'
    | 'main'
  >('splash');
  const [accountLabel, setAccountLabel] = useState('tài khoản này');
  const [onboardingUser, setOnboardingUser] = useState<CurrentUser | null>(
    null,
  );
  const [onboardingContext, setOnboardingContext] =
    useState<OnboardingContext | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [registrationInput, setRegistrationInput] = useState<RegisterRequestOtpInput | null>(null);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryOtp, setRecoveryOtp] = useState('');
  const transition = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (user?.setting?.locale === 'vi' || user?.setting?.locale === 'en') {
      setLocale(user.setting.locale);
    }
  }, [setLocale, user?.id, user?.setting?.locale]);

  const routeAuthenticatedUser = useCallback(async (authenticatedUser: CurrentUser) => {
    setOnboardingUser(authenticatedUser);
    setScreen('checking');
    setSetupError(null);
    try {
      const context = await sessionService.loadOnboardingContext();
      setOnboardingContext(context);
      setScreen(requiresOnboarding(context) ? 'onboarding' : 'main');
    } catch (reason) {
      setSetupError(reason instanceof Error ? reason.message : t('Không thể tải trạng thái thiết lập từ máy chủ.'));
      setScreen('setup-error');
    }
  }, [t]);

  const showLogin = useCallback(() => {
    Animated.timing(transition, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      transition.setValue(1);
      setScreen('checking');
      void restoreSession().then(async user => {
        if (user) {
          setOnboardingUser(user);
          setAccountLabel(
            user.profile?.full_name?.trim() || user.email || t('tài khoản này'),
          );
          const promptKey = `${TOKEN_KEYS.resumeSessionPromptDate}:${user.id ?? user.email ?? 'account'}`;
          const alreadyPromptedToday = await tokenStorage.get(promptKey) === localDateKey();
          if (alreadyPromptedToday) {
            await routeAuthenticatedUser(user);
          } else {
            await tokenStorage.set(promptKey, localDateKey());
            setScreen('resume');
          }
        } else {
          setOnboardingUser(null);
          setScreen('login');
        }
      });
    });
  }, [restoreSession, routeAuthenticatedUser, t, transition]);

  const useAnotherAccount = useCallback(async () => {
    await logout();
    setOnboardingUser(null);
    setOnboardingContext(null);
    setSetupError(null);
    setScreen('login');
  }, [logout]);

  const handleAuthenticated = useCallback(async () => {
    const user = await restoreSession(true);
    if (user) {
      await routeAuthenticatedUser(user);
    } else {
      setSetupError(t('Không thể tải hồ sơ người dùng sau khi đăng nhập.'));
      setScreen('setup-error');
    }
  }, [restoreSession, routeAuthenticatedUser, t]);

  return (
    <View style={styles.container}>
      {screen === 'splash' ? (
        <SplashScreen onFinished={showLogin} />
      ) : screen === 'checking' ? (
        <View style={styles.checking}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : screen === 'setup-error' ? (
        <View style={styles.setupError}>
          <Text style={styles.setupErrorTitle}>
            {t('Chưa thể tải thiết lập')}
          </Text>
          <Text style={styles.setupErrorMessage}>
            {setupError ?? t('Vui lòng kiểm tra kết nối và thử lại.')}
          </Text>
          <Button
            fullWidth
            onPress={() => {
              if (onboardingUser) {
                routeAuthenticatedUser(onboardingUser);
              } else {
                setScreen('login');
              }
            }}
          >
            {onboardingUser ? t('Thử lại') : t('Về đăng nhập')}
          </Button>
          <Button fullWidth variant="text" onPress={useAnotherAccount}>
            {t('Đăng xuất')}
          </Button>
        </View>
      ) : screen === 'register' ? (
        <RegisterScreen
          onBackToLogin={() => setScreen('login')}
          onGoogleRegistered={handleAuthenticated}
          onOtpRequested={input => {
            setRegistrationInput(input);
            setScreen('registerOtp');
          }}
        />
      ) : screen === 'registerOtp' && registrationInput ? (
        <OtpVerificationScreen
          description={t('Mã xác nhận 6 số đã được gửi về email của bạn.')}
          email={registrationInput.email}
          onBack={() => setScreen('register')}
          onConfirm={async otp => {
            await authService.verifyRegistrationOtp({ email: registrationInput.email, otp });
            await handleAuthenticated();
          }}
          onResend={async () => { await authService.requestRegistrationOtp(registrationInput); }}
        />
      ) : screen === 'forgotPassword' ? (
        <ForgotPasswordScreen
          onBack={() => setScreen('login')}
          onOtpRequested={email => {
            setRecoveryEmail(email);
            setScreen('forgotOtp');
          }}
        />
      ) : screen === 'forgotOtp' ? (
        <OtpVerificationScreen
          description={t('Mã xác nhận 6 số đã được gửi về email của bạn.')}
          email={recoveryEmail}
          onBack={() => setScreen('forgotPassword')}
          onConfirm={otp => {
            setRecoveryOtp(otp);
            setScreen('resetPassword');
          }}
          onResend={async () => { await authService.requestPasswordReset({ email: recoveryEmail }); }}
        />
      ) : screen === 'resetPassword' ? (
        <ResetPasswordScreen
          email={recoveryEmail}
          onBack={() => setScreen('forgotOtp')}
          onDone={() => setScreen('login')}
          otp={recoveryOtp}
        />
      ) : screen === 'login' || screen === 'resume' ? (
        <Animated.View
          style={[
            styles.screenLayer,
            {
              opacity: transition,
              transform: [
                {
                  translateY: transition.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <LoginScreen
            onAuthenticated={handleAuthenticated}
            onForgotPassword={() => setScreen('forgotPassword')}
            onRegister={() => setScreen('register')}
          />
          <ResumeSessionModal
            accountLabel={accountLabel}
            onContinue={() => {
              if (onboardingUser) {
                routeAuthenticatedUser(onboardingUser);
              }
            }}
            onUseAnotherAccount={useAnotherAccount}
            visible={screen === 'resume'}
          />
        </Animated.View>
      ) : screen === 'onboarding' && onboardingContext && onboardingUser ? (
        <OnboardingScreen
          initialUser={onboardingUser}
          initialContext={onboardingContext}
          onComplete={() => setScreen('main')}
          onDecline={useAnotherAccount}
        />
      ) : (
        <MainLayout
          onLogout={() => {
            void logout().then(() => setScreen('login'));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  screenLayer: { flex: 1 },
  checking: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  setupError: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: colors.background,
  },
  setupErrorTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  setupErrorMessage: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 8,
    textAlign: 'center',
  },
});

export default App;
