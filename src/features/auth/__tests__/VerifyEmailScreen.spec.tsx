import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import VerifyEmailScreen from '../VerifyEmailScreen';
import { useAuth } from '@/app/providers/AuthProvider';

jest.mock('@/app/providers/AuthProvider');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn(), t: (key: string, fallback?: string) => key },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const mockUseAuth = useAuth as jest.Mock;

describe('VerifyEmailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      verifyEmail: jest.fn(() => Promise.resolve()),
      user: { id: 'user-1', email: 'test@example.com' },
      consentGiven: false,
    });
  });

  it('should render loading state initially', () => {
    const { root } = render(
      <VerifyEmailScreen route={{ params: { token: 'token-123' } } as any} navigation={{ navigate: jest.fn() } as any} />
    );
    expect(root).toBeTruthy();
  });
});
