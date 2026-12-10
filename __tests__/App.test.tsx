/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
jest.mock('lucide-react-native', () => {
  const ReactActual = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const Icon = () => ReactActual.createElement(View);
  return {
    ArrowRight: Icon,
    BarChart3: Icon,
    BookOpen: Icon,
    CalendarDays: Icon,
    Camera: Icon,
    ChevronLeft: Icon,
    CircleCheck: Icon,
    CircleX: Icon,
    HeartPulse: Icon,
    House: Icon,
    Info: Icon,
    TriangleAlert: Icon,
    User: Icon,
    X: Icon,
  };
});

jest.mock('../src/features/auth/hooks/useGoogleLogin', () => ({
  useGoogleLogin: jest.fn(),
}));

import { Button } from '../src/components';
import { useGoogleLogin } from '../src/features/auth/hooks/useGoogleLogin';
import { LoginScreen } from '../src/features/auth/screens/LoginScreen';
import { SplashScreen } from '../src/features/auth/screens/SplashScreen';

jest.mock('react-native-config', () => ({
  API_BASE_URL: 'https://api.test.local',
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, props, children),
  };
});

import App from '../App';

const mockUseGoogleLogin = jest.mocked(useGoogleLogin);
jest.setTimeout(15000);

beforeEach(() => {
  mockUseGoogleLogin.mockReturnValue({
    signInWithGoogle: jest.fn().mockResolvedValue(null),
    loading: false,
    error: null,
  });
});

test('shows splash screen and transitions to email login after 3 seconds', async () => {
  jest.useFakeTimers();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });

  expect(renderer!.root.findAllByType(SplashScreen)).toHaveLength(1);

  await ReactTestRenderer.act(async () => {
    jest.advanceTimersByTime(3260);
  });

  expect(renderer!.root.findAllByType(LoginScreen)).toHaveLength(1);
  expect(JSON.stringify(renderer!.toJSON())).toContain('Google');
  expect(JSON.stringify(renderer!.toJSON())).not.toContain('Apple');
  await ReactTestRenderer.act(() => {
    renderer!.unmount();
  });
  jest.useRealTimers();
});

test('calls the authenticated handler after Google sign-in succeeds', async () => {
  const signInWithGoogle = jest.fn().mockResolvedValue({
    access_token: 'access',
    refresh_token: 'refresh',
    user_id: 'user',
  });
  const onAuthenticated = jest.fn();
  mockUseGoogleLogin.mockReturnValue({
    signInWithGoogle,
    loading: false,
    error: null,
  });

  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <LoginScreen onAuthenticated={onAuthenticated} />,
    );
  });

  const googleButton = renderer!.root
    .findAllByType(Button)
    .find(button => button.props.accessibilityLabel === 'Tiếp tục với Google');
  expect(googleButton).toBeDefined();

  await ReactTestRenderer.act(async () => {
    await googleButton!.props.onPress();
  });

  expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  expect(onAuthenticated).toHaveBeenCalledTimes(1);
});
