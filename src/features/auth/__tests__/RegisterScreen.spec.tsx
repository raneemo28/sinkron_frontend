import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RegisterScreen from '../RegisterScreen';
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

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      register: jest.fn().mockResolvedValue({ message: 'Check your email' }),
    });
  });

  it('should render register form', () => {
    const { getByText } = render(
      <RegisterScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );
    expect(getByText('auth.createAccountTitle')).toBeTruthy();
  });

  it('should register with valid data', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByPlaceholderText, getByText } = render(
      <RegisterScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.namePlaceholder'), 'John Doe');
    fireEvent.changeText(getByPlaceholderText('auth.emailPlaceholder'), 'john@example.com');
    fireEvent.changeText(getByPlaceholderText('auth.passwordPlaceholderRegister'), 'StrongPass1!');
    fireEvent.press(getByText('auth.signUp'));

    await waitFor(() => {
      expect(mockUseAuth().register).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('should show validation errors for invalid email', async () => {
    const { getByPlaceholderText, getByText } = render(
      <RegisterScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() } as any} />
    );

    fireEvent.changeText(getByPlaceholderText('auth.emailPlaceholder'), 'invalid');
    fireEvent.press(getByText('auth.signUp'));

    expect(getByText('auth.invalidEmail')).toBeTruthy();
    expect(mockUseAuth().register).not.toHaveBeenCalled();
  });

  it('should navigate to login', async () => {
    const mockNavigation = { navigate: jest.fn(), goBack: jest.fn() } as any;
    const { getByText } = render(
      <RegisterScreen navigation={mockNavigation} />
    );
    fireEvent.press(getByText('auth.logIn'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Login');
  });
});
