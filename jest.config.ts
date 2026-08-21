import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
  preset: '@react-native/jest-preset',
  testRegex: '.*\\.spec\\.(ts|tsx)$',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^expo-secure-store$': '<rootDir>/__mocks__/expo-secure-store.ts',
    '^expo-notifications$': '<rootDir>/__mocks__/expo-notifications.ts',
    '^expo-device$': '<rootDir>/__mocks__/expo-device.ts',
    '^expo-av$': '<rootDir>/__mocks__/expo-av.ts',
    '^expo-localization$': '<rootDir>/__mocks__/expo-localization.ts',
    '^expo-modules-core$': '<rootDir>/__mocks__/expo-modules-core.ts',
    '^expo-file-system$': '<rootDir>/__mocks__/expo-file-system.ts',
    '^expo-file-system/legacy$': '<rootDir>/__mocks__/expo-file-system.ts',
    '^@react-native-community/netinfo$': '<rootDir>/__mocks__/@react-native-community-netinfo.ts',
    '^expo/virtual/env$': '<rootDir>/__mocks__/expo-virtual-env.ts',
    '^expo-font$': '<rootDir>/__mocks__/expo-font.ts',
    '^expo-splash-screen$': '<rootDir>/__mocks__/expo-splash-screen.ts',
    '^expo-status-bar$': '<rootDir>/__mocks__/expo-status-bar.ts',
    '^expo-sqlite$': '<rootDir>/__mocks__/expo-sqlite.ts',
    '^expo-speech$': '<rootDir>/__mocks__/expo-speech.ts',
    '^drizzle-orm/expo-sqlite$': '<rootDir>/__mocks__/drizzle-orm-expo-sqlite.ts',
    '^@expo/vector-icons$': '<rootDir>/__mocks__/expo-vector-icons.ts',
    '\\.gguf$': '<rootDir>/__mocks__/fileMock.js',
    '\\.(ttf|otf)$': '<rootDir>/__mocks__/fileMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|react-native|@react-native-community|@react-navigation|expo|@expo|llama\\.rn|babel-plugin|@babel|react-i18next|i18next|drizzle-orm|@tanstack)/)',
  ],
  collectCoverageFrom: ['src/ai/**/*.{ts,tsx}'],
  coverageDirectory: '../coverage',
  coveragePathIgnorePatterns: [
    '<rootDir>/src/ai/safety/bertClassifier.ts',
    '<rootDir>/src/ai/safety/bertModelAssets.ts',
    '<rootDir>/src/ai/safety/tokenizer.ts',
  ],
};

export default config;

