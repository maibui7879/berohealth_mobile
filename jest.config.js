module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|react-native-css-interop)/)',
  ],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest.css.js',
  },
};
