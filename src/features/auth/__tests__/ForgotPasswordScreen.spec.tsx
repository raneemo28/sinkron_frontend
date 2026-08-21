import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ForgotPasswordScreen from '../ForgotPasswordScreen';
import { authApi } from '@/api/auth.api';

jest.mock('@/api/auth.api');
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

describe('ForgotPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthApi.forgotPassword.mockResolvedValue({ data: {} });
  });

  it('should render forgot password form', () => {
    const { getByText } = render(
      <ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );
    expect(getByText('auth.forgotPassword')).toBeTruthy();
  });

  it('should submit with valid email', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByPlaceholderText, getByText } = render(
      <ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.emailPlaceholder'), 'user@example.com');
    fireEvent.press(getByText('auth.sendResetLink'));

    await waitFor(() => {
      expect(mockAuthApi.forgotPassword).toHaveBeenCalledWith({ email: 'user@example.com' });
    });

    alertSpy.mockRestore();
  });

  it('should show error for invalid email', async () => {
    const { getByPlaceholderText, getByText } = render(
      <ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.emailPlaceholder'), 'invalid');
    fireEvent.press(getByText('auth.sendResetLink'));

    expect(getByText('auth.invalidEmail')).toBeTruthy();
    expect(mockAuthApi.forgotPassword).not.toHaveBeenCalled();
  });

  it('should navigate back to login', async () => {
    const mockNavigation = { navigate: jest.fn(), goBack: jest.fn() } as any;
    const { getByText } = render(
      <ForgotPasswordScreen navigation={mockNavigation} />
    );
    fireEvent.press(getByText('auth.backToLogin'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Login');
  });
});
