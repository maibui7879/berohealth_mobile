import './global.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  LogBox,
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
import { BrandLogo } from './src/features/auth/components/BrandLogo';
import { OnboardingScreen } from './src/features/onboarding/screens/OnboardingScreen';
import { MainLayout } from './src/navigation/MainLayout';
import { TOKEN_KEYS } from './src/core/config';
import { tokenStorage } from './src/core/api/token-storage';
import {
  registerBackgroundPushHandler,
  registerNotificationOpenHandlers,
  registerPushNotifications,
} from './src/core/notifications/push';

registerBackgroundPushHandler();

if (__DEV__) {
  LogBox.ignoreAllLogs(true);
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

type LogoLayout = { x: number; y: number; width: number; height: number };
const SPLASH_LOGO_SIZE = 112;
const LOGIN_LOGO_SIZE = 52;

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
  const logoScaleProgress = useRef(new Animated.Value(0)).current;
  const logoMoveProgress = useRef(new Animated.Value(0)).current;
  const morphOverlayOpacity = useRef(new Animated.Value(1)).current;
  const morphStarted = useRef(false);
  const [splashLogoLayout, setSplashLogoLayout] = useState<LogoLayout | null>(null);
  const [loginLogoLayout, setLoginLogoLayout] = useState<LogoLayout | null>(null);
  const [isLogoMorphing, setIsLogoMorphing] = useState(false);
  const [isSplashExiting, setIsSplashExiting] = useState(false);
  const [sharedLogoActive, setSharedLogoActive] = useState(true);
  const [openNotificationsOnMain, setOpenNotificationsOnMain] = useState(false);

  useEffect(() => {
    if (!user?.id) return undefined;
    let disposePush: (() => void) | undefined;
    void registerPushNotifications()
      .then(dispose => {
        disposePush = dispose;
      })
      .catch(error => {
        if (__DEV__) console.warn('Push notification setup failed', error);
      });
    const disposeOpenHandlers = registerNotificationOpenHandlers(route => {
      if (route === 'notifications' || route === '/notifications') {
        setOpenNotificationsOnMain(true);
      }
    });
    return () => {
      disposePush?.();
      disposeOpenHandlers();
    };
  }, [user?.id]);

  useEffect(() => {
    if (user?.setting?.locale === 'vi' || user?.setting?.locale === 'en') {
      setLocale(user.setting.locale);
    }
  }, [setLocale, user?.id, user?.setting?.locale]);

  const routeAuthenticatedUser = useCallback(async (authenticatedUser: CurrentUser, showChecking = true) => {
    setOnboardingUser(authenticatedUser);
    if (showChecking) setScreen('checking');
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
      transition.setValue(0);
      setScreen('checking');
      void restoreSession().then(async user => {
        if (user) {
          setSharedLogoActive(false);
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
            transition.setValue(1);
            setScreen('resume');
          }
        } else {
          setOnboardingUser(null);
          transition.setValue(0);
          logoScaleProgress.setValue(0);
          logoMoveProgress.setValue(0);
          morphOverlayOpacity.setValue(1);
          morphStarted.current = false;
          setSharedLogoActive(true);
          setShowMorphLogo(true);
          setIsLogoMorphing(true);
          setIsSplashExiting(true);
          setScreen('login');
        }
      });
    });
  }, [logoMoveProgress, logoScaleProgress, morphOverlayOpacity, restoreSession, routeAuthenticatedUser, t, transition]);

  const [showMorphLogo, setShowMorphLogo] = useState(false);

  const handleLoginLogoLayout = useCallback((layout: LogoLayout) => {
    setLoginLogoLayout(layout);
  }, []);

  useEffect(() => {
    // Đợi overlay đã mount rồi mới chạy để người dùng thấy đủ từ scale = 1.
    if (!isSplashExiting || !showMorphLogo || !isLogoMorphing || morphStarted.current || !splashLogoLayout || !loginLogoLayout) {
      return;
    }

    morphStarted.current = true;
    Animated.parallel([
      Animated.timing(logoScaleProgress, {
        toValue: 1,
        duration: 560,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoMoveProgress, {
        toValue: 1,
        duration: 560,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsLogoMorphing(false);
      setSharedLogoActive(false);
      Animated.parallel([
        Animated.timing(transition, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsSplashExiting(false);
      });
    });
  }, [isLogoMorphing, isSplashExiting, loginLogoLayout, logoMoveProgress, logoScaleProgress, morphOverlayOpacity, showMorphLogo, splashLogoLayout, transition]);

  const useAnotherAccount = useCallback(async () => {
    await logout();
    setSharedLogoActive(false);
    setOnboardingUser(null);
    setOnboardingContext(null);
    setSetupError(null);
    setScreen('login');
  }, [logout]);

  const handleAuthenticated = useCallback(async () => {
    setSharedLogoActive(false);
    const user = await restoreSession(true);
    if (user) {
      setOnboardingUser(user);
      setScreen('main');
      void routeAuthenticatedUser(user, false);
    } else {
      setSetupError(t('Không thể tải hồ sơ người dùng sau khi đăng nhập.'));
      setScreen('setup-error');
    }
  }, [restoreSession, routeAuthenticatedUser, t]);

  const morphLogoTranslateX = splashLogoLayout && loginLogoLayout
    ? logoMoveProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [
          0,
          loginLogoLayout.x + loginLogoLayout.width / 2 - (splashLogoLayout.x + splashLogoLayout.width / 2),
        ],
      })
    : 0;
  const morphLogoTranslateY = splashLogoLayout && loginLogoLayout
    ? logoMoveProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [
          0,
          loginLogoLayout.y + loginLogoLayout.height / 2 - (splashLogoLayout.y + splashLogoLayout.height / 2),
        ],
      })
    : 0;
  const morphLogoScale = splashLogoLayout && loginLogoLayout
    ? logoScaleProgress.interpolate({
        inputRange: [0, 1],
        // Kích thước visual cố định của design: 112px ở Splash → 52px ở Login.
        // Không dùng width đo runtime vì frame trong ScrollView có thể trả về giá trị
        // đã bị ảnh hưởng bởi margin/transform và làm logo phóng đại.
        outputRange: [1, LOGIN_LOGO_SIZE / SPLASH_LOGO_SIZE],
      })
    : 1;

  return (
    <View style={styles.container}>
      {screen === 'splash' ? null : screen === 'checking' ? (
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
            setSharedLogoActive(false);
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
            setSharedLogoActive(false);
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
            onForgotPassword={() => {
              setSharedLogoActive(false);
              setScreen('forgotPassword');
            }}
            onRegister={() => {
              setSharedLogoActive(false);
              setScreen('register');
            }}
            transition={transition}
            hideLogoDuringMorph={sharedLogoActive && Boolean(splashLogoLayout)}
            onLogoLayout={handleLoginLogoLayout}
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
          userName={user?.profile?.full_name}
          onOpenNotifications={() => setOpenNotificationsOnMain(true)}
          openNotifications={openNotificationsOnMain}
          onNotificationsOpened={() => setOpenNotificationsOnMain(false)}
          onLogout={() => {
            void logout().then(() => setScreen('login'));
          }}
        />
      )}
      {sharedLogoActive && splashLogoLayout ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.morphLogo,
            {
              opacity: 1,
              left: splashLogoLayout.x,
              top: splashLogoLayout.y,
              transform: [
                { translateX: morphLogoTranslateX },
                { translateY: morphLogoTranslateY },
              ],
            },
          ]}
        >
          <Animated.View style={{ transform: [{ scale: morphLogoScale }] }}>
            <BrandLogo size={112} />
          </Animated.View>
        </Animated.View>
      ) : null}
      <View pointerEvents="none" style={styles.splashOverlay}>
        <SplashScreen
          active={screen === 'splash' || isSplashExiting}
          hideLogo={sharedLogoActive && Boolean(splashLogoLayout)}
          isExiting={isSplashExiting}
          onFinished={showLogin}
          onLogoLayout={setSplashLogoLayout}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, position: 'relative' },
  screenLayer: { flex: 1 },
  splashOverlay: { ...StyleSheet.absoluteFill, zIndex: 10 },
  morphLogo: { position: 'absolute', width: SPLASH_LOGO_SIZE, height: SPLASH_LOGO_SIZE, zIndex: 20 },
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
