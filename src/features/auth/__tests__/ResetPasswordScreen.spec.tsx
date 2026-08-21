import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ResetPasswordScreen from '../ResetPasswordScreen';
import { authApi } from '@/api/auth.api';
import { useAuth } from '@/app/providers/AuthProvider';

jest.mock('@/api/auth.api');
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

const mockAuthApi = authApi as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthApi.resetPassword.mockResolvedValue({ data: {} });
    mockUseAuth.mockReturnValue({ user: null, loading: false, sessionReady: true, consentGiven: false });
  });

  it('should show error when token is missing', async () => {
    const { getAllByText } = render(
      <ResetPasswordScreen route={{ params: {} }} navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );
    await waitFor(() => {
      expect(getAllByText('auth.invalidOrExpiredToken').length).toBeGreaterThan(0);
    });
  });

  it('should reset password with valid data', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByPlaceholderText, getByText } = render(
      <ResetPasswordScreen route={{ params: { token: 'valid-token' } }} navigation={{ navigate: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.newPasswordPlaceholder'), 'NewPass1!');
    fireEvent.changeText(getByPlaceholderText('auth.confirmPasswordPlaceholder'), 'NewPass1!');
    fireEvent.press(getByText('auth.changePassword'));

    await waitFor(() => {
      expect(mockAuthApi.resetPassword).toHaveBeenCalledWith({ token: 'valid-token', newPassword: 'NewPass1!' });
      expect(alertSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('should show error for mismatched passwords', async () => {
    const { getByPlaceholderText, getByText } = render(
      <ResetPasswordScreen route={{ params: { token: 'valid-token' } }} navigation={{ navigate: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.newPasswordPlaceholder'), 'NewPass1!');
    fireEvent.changeText(getByPlaceholderText('auth.confirmPasswordPlaceholder'), 'DifferentPass1!');
    fireEvent.press(getByText('auth.changePassword'));

    expect(screen.queryAllByText('auth.passwordMismatch').length).toBeGreaterThan(0);
  });

  it('should show error for short password', async () => {
    const { getByPlaceholderText, getByText } = render(
      <ResetPasswordScreen route={{ params: { token: 'valid-token' } }} navigation={{ navigate: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.newPasswordPlaceholder'), 'short');
    fireEvent.changeText(getByPlaceholderText('auth.confirmPasswordPlaceholder'), 'short');
    fireEvent.press(getByText('auth.changePassword'));

    expect(screen.queryAllByText('auth.passwordMin').length).toBeGreaterThan(0);
  });
});
