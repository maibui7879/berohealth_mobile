module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|react-native-css-interop|lucide-react-native|react-native-config)/)',
  ],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest.css.js',
  },
};
