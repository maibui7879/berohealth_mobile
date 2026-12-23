const { createRequire } = require('node:module');
const preset = require('@react-native/jest-preset');
const presetRequire = createRequire(
  require.resolve('@react-native/jest-preset'),
);
const babelJest = presetRequire.resolve('babel-jest');

module.exports = {
  preset: '@react-native/jest-preset',
  // Preserve the preset's asset transformer and extend JS handling to Lucide ESM.
  transform: {
    ...preset.transform,
    '^.+\\.(js|ts|tsx)$': babelJest,
    '^.+\\.mjs$': babelJest,
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|react-native-css-interop|react-native-webview|lucide-react-native|react-native-config|react-native-image-picker|@notifee)/)',
  ],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest.css.js',
  },
};
