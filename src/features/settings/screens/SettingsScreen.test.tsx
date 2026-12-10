import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('lucide-react-native', () => {
  const Icon = () => null;
  return new Proxy({}, { get: () => Icon });
});

const mockSetLocale = jest.fn();
const mockTranslate = (source: string) => source;
jest.mock('../../../core/i18n/I18nProvider', () => ({
  useTranslation: () => ({
    locale: 'vi',
    setLocale: mockSetLocale,
    t: mockTranslate,
  }),
}));
jest.mock('../../../core/services', () => ({
  usersService: {
    getSettings: jest.fn(),
    updateLocale: jest.fn(),
    updateSettings: jest.fn(),
  },
}));

import { usersService } from '../../../core/services';
import { SettingsScreen } from './SettingsScreen';

jest.setTimeout(15000);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(usersService.getSettings).mockResolvedValue({
    locale: 'vi',
    show_water: true,
    show_calories: true,
    show_workout: true,
    remind_water: true,
    remind_meals: true,
    water_interval_mins: 120,
    water_start_time: '11:00',
    water_end_time: '20:30',
  });
  jest.mocked(usersService.updateLocale).mockResolvedValue({ locale: 'en' });
  jest.mocked(usersService.updateSettings).mockResolvedValue({});
});

test('persists app language and applies it globally only after backend success', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<SettingsScreen />);
    await Promise.resolve();
  });

  const englishOption = renderer!.root.findByProps({
    accessibilityLabel: 'Tiếng Anh',
  });
  await ReactTestRenderer.act(async () => {
    await englishOption.props.onPress();
  });

  expect(usersService.updateLocale).toHaveBeenCalledWith('en');
  expect(mockSetLocale).toHaveBeenCalledWith('en');
});

test('persists personalization toggles through user settings API', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<SettingsScreen />);
    await Promise.resolve();
  });

  const waterReminder = renderer!.root.findByProps({
    accessibilityLabel: 'Nhắc uống nước',
  });
  await ReactTestRenderer.act(async () => {
    await waterReminder.props.onValueChange(false);
    await Promise.resolve();
  });

  expect(usersService.updateSettings).toHaveBeenCalledWith({
    remind_water: false,
  });
});
