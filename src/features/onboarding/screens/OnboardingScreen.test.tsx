import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: ({
      children,
      edges: _edges,
      ...props
    }: {
      children: React.ReactNode;
      edges?: string[];
    }) => ReactActual.createElement(View, props, children),
  };
});

jest.mock('../../../core/services', () => ({
  sessionService: { loadOnboardingContext: jest.fn() },
  usersService: {
    updateProfile: jest.fn(),
    updateFoodPreferences: jest.fn(),
    updateAllergies: jest.fn(),
  },
  wellnessService: { acceptConsent: jest.fn() },
}));

import { Button } from '../../../components';
import {
  sessionService,
  usersService,
  wellnessService,
  type CurrentUser,
  type OnboardingContext,
} from '../../../core/services';
import { OnboardingScreen } from './OnboardingScreen';

// Real native UI modules can take longer to initialize on a cold Jest cache.
jest.setTimeout(30000);

const makeContext = (
  overrides: Partial<OnboardingContext> = {},
): OnboardingContext => ({
  onboarding: {
    enabled_modules: ['nutrition'],
    missing_fields: {},
    metrics: {
      age: 30,
      bmr: 1500,
      tdee: 2200,
      daily_kcal_target: 1700,
      daily_water_target: 2100,
      bmr_formula: 'MIFFLIN_ST_JEOR',
      hydration_requires_professional_advice: false,
    },
    disclaimer: 'Chỉ mang tính tham khảo.',
    ...overrides.onboarding,
  },
  consent: {
    current_version: '2026-11-14',
    accepted: true,
    history: [],
    ...overrides.consent,
  },
  legal: overrides.legal ?? null,
});

const pressButton = async (
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
) => {
  const button = renderer.root
    .findAllByType(Button)
    .find(candidate => candidate.props.children === label);
  expect(button).toBeDefined();
  await ReactTestRenderer.act(async () => {
    await button!.props.onPress();
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(usersService.updateProfile).mockResolvedValue({ profile: {} });
  jest.mocked(usersService.updateAllergies).mockResolvedValue({ profile: {} });
  jest.mocked(usersService.updateFoodPreferences).mockResolvedValue([]);
  jest
    .mocked(wellnessService.acceptConsent)
    .mockResolvedValue(makeContext().consent);
});

test('uses backend missing fields to decide what profile data to request', async () => {
  const initialContext = makeContext({
    onboarding: {
      enabled_modules: ['nutrition'],
      missing_fields: { nutrition: ['height_cm'] },
      metrics: makeContext().onboarding.metrics,
      disclaimer: 'Chỉ mang tính tham khảo.',
    },
  });
  const afterModuleSave = makeContext({
    onboarding: {
      ...initialContext.onboarding,
      missing_fields: { nutrition: ['height_cm'] },
    },
  });
  const completeContext = makeContext();
  jest
    .mocked(sessionService.loadOnboardingContext)
    .mockResolvedValueOnce(afterModuleSave)
    .mockResolvedValueOnce(completeContext)
    .mockResolvedValue(completeContext);

  const onComplete = jest.fn();
  const initialUser: CurrentUser = {
    profile: {},
    allergies: [{ allergen_name: 'Đậu phộng' }],
  };
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <OnboardingScreen
        initialUser={initialUser}
        initialContext={initialContext}
        onComplete={onComplete}
        onDecline={jest.fn()}
      />,
    );
  });

  await pressButton(renderer!, 'Tiếp tục');
  expect(usersService.updateProfile).toHaveBeenNthCalledWith(1, {
    enabled_modules: ['nutrition'],
    diet_type: 'STANDARD',
  });

  const heightInput = renderer!.root.findByProps({
    accessibilityLabel: 'Chiều cao tính bằng centimet',
  });
  await ReactTestRenderer.act(() => heightInput.props.onChangeText('170'));
  expect(
    renderer!.root
      .findAllByType(Button)
      .some(candidate => candidate.props.children === 'Lưu hồ sơ'),
  ).toBe(true);
  await pressButton(renderer!, 'Lưu hồ sơ');
  expect(usersService.updateProfile).toHaveBeenNthCalledWith(2, {
    height_cm: 170,
  });
  await pressButton(renderer!, 'Tiếp tục');
  await pressButton(renderer!, 'Lưu cá nhân hóa');
  expect(usersService.updateAllergies).toHaveBeenCalledWith(['Đậu phộng']);
  expect(
    renderer!.root.findByProps({
      accessibilityLabel: 'Nhu cầu năng lượng (TDEE): 2200',
    }),
  ).toBeDefined();

  await pressButton(renderer!, 'Bắt đầu sử dụng');
  expect(onComplete).toHaveBeenCalledTimes(1);
});

test('requires backend-versioned consent and submits enabled modules', async () => {
  const legal = {
    version: 'server-current-version',
    terms: 'Điều khoản do backend trả về.',
    privacy: 'Chính sách do backend trả về.',
    medical_disclaimer: 'Lưu ý y tế do backend trả về.',
  };
  const initialContext = makeContext({
    consent: {
      current_version: legal.version,
      accepted: false,
      history: [],
    },
    legal,
  });
  const acceptedContext = makeContext({
    onboarding: {
      ...initialContext.onboarding,
      enabled_modules: ['water'],
    },
  });
  jest
    .mocked(sessionService.loadOnboardingContext)
    .mockResolvedValueOnce(acceptedContext)
    .mockResolvedValueOnce(acceptedContext);

  const initialUser: CurrentUser = {
    profile: { hydration_restricted: false },
  };
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <OnboardingScreen
        initialUser={initialUser}
        initialContext={initialContext}
        onComplete={jest.fn()}
        onDecline={jest.fn()}
      />,
    );
  });

  expect(
    renderer!.root.findByProps({
      children: 'Điều khoản do backend trả về.',
    }),
  ).toBeDefined();
  const consentCheck = renderer!.root.findByProps({
    accessibilityLabel: 'Đồng ý điều khoản, quyền riêng tư và lưu ý y tế',
  });
  await ReactTestRenderer.act(() => consentCheck.props.onPress());
  await pressButton(renderer!, 'Đồng ý và tiếp tục');
  expect(wellnessService.acceptConsent).toHaveBeenCalledWith(legal.version);

  await pressButton(renderer!, 'Tiếp tục');
  expect(usersService.updateProfile).toHaveBeenCalledWith({
    enabled_modules: ['water'],
    hydration_restricted: false,
  });
});
