/* global jest */
jest.mock('react-native-config', () => ({
  __esModule: true,
  default: { API_BASE_URL: 'https://api.test.local' },
}));
jest.mock('react-native-webview', () => ({
  WebView: 'WebView',
}));
jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
