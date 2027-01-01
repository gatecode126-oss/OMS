module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-webrtc)',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // Jest cannot read the ESM build that the react-native export condition picks.
  moduleNameMapper: { '^lucide-react-native$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js' },
  collectCoverage: true,
  collectCoverageFrom: [
    'src/shared/store/offlineStore.ts',
    'src/shared/store/themeStore.ts',
    'src/shared/hooks/useTheme.ts',
    'src/shared/utils/format.ts',
  ],
  coverageThreshold: {
    global: {
      statements: 95,
      branches: 95,
      functions: 95,
      lines: 95,
    },
  },
};
