import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ConsentScreen from '../ConsentScreen';
import { useAuth } from '@/app/providers/AuthProvider';
import { usersApi } from '@/api/users.api';

jest.mock('@/app/providers/AuthProvider');
jest.mock('@/api/users.api');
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
const mockUsersApi = usersApi as jest.Mock;

describe('ConsentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      giveConsent: jest.fn(),
    });
    mockUsersApi.consent.mockResolvedValue({ data: {} });
  });

  it('should render consent screen', () => {
    const { getByText } = render(
      <ConsentScreen navigation={{ navigate: jest.fn() } as any} />
    );
    expect(getByText('consent.welcomeToSinkron')).toBeTruthy();
  });

  it('should call giveConsent when accepted', async () => {
    const giveConsentSpy = jest.fn();
    mockUseAuth.mockReturnValue({
      giveConsent: giveConsentSpy,
    });

    const { getByText } = render(
      <ConsentScreen navigation={{ navigate: jest.fn() } as any} />
    );
    fireEvent.press(getByText('consent.iUnderstandAccept'));

    await waitFor(() => {
      expect(giveConsentSpy).toHaveBeenCalled();
    });
  });

  it('should show alert on error', async () => {
    mockUseAuth.mockReturnValue({
      giveConsent: jest.fn().mockRejectedValue(new Error('Network error')),
    });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText } = render(
      <ConsentScreen navigation={{ navigate: jest.fn() } as any} />
    );
    fireEvent.press(getByText('consent.iUnderstandAccept'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});
