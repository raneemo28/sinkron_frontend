import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoginScreen from '../LoginScreen';
import RegisterScreen from '../RegisterScreen';
import ForgotPasswordScreen from '../ForgotPasswordScreen';
import ResetPasswordScreen from '../ResetPasswordScreen';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../../../app/providers/AuthProvider', () => ({
  useAuth: () => ({
    login: jest.fn(),
    register: jest.fn(),
    googleLogin: jest.fn(),
  }),
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
  },
  statusCodes: {},
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

jest.mock('../../../api/auth.api', () => ({
  authApi: {
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  },
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ timeZone: 'UTC' }],
}));

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
} as any;

describe('Auth E2E Flows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Login flow', () => {
    it('should render login form and allow navigation to forgot password', () => {
      const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
      fireEvent.press(getByText('auth.forgotPassword'));
      expect(mockNavigation.navigate).toHaveBeenCalledWith('ForgotPassword');
    });

    it('should allow navigation to register screen', () => {
      const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
      fireEvent.press(getByText('auth.createAccount'));
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Register');
    });
  });

  describe('Register flow', () => {
    it('should allow navigation back to login', () => {
      const { getByText } = render(<RegisterScreen navigation={mockNavigation} />);
      fireEvent.press(getByText('auth.logIn'));
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Login');
    });
  });

  describe('Forgot Password flow', () => {
    it('should allow navigation back to login', () => {
      const { getByText } = render(<ForgotPasswordScreen navigation={mockNavigation} />);
      fireEvent.press(getByText('auth.backToLogin'));
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Login');
    });
  });

  describe('Reset Password flow', () => {
    it('should show error when token is missing', () => {
      const route = { params: {} } as any;
      const { getAllByText } = render(
        <ResetPasswordScreen route={route} navigation={mockNavigation} />
      );
      const errors = getAllByText('The reset link is invalid or has expired.');
      expect(errors.length).toBeGreaterThanOrEqual(1);
    });

    it('should allow navigation back to login after successful reset', async () => {
      const route = { params: { token: 'valid-token' } } as any;
      const authApi = require('../../../api/auth.api').authApi;
      authApi.resetPassword.mockResolvedValue({ data: {} });

      const { getByText, getByPlaceholderText } = render(
        <ResetPasswordScreen route={route} navigation={mockNavigation} />
      );

      fireEvent.changeText(getByPlaceholderText('auth.newPasswordPlaceholder'), 'NewPass1!');
      fireEvent.changeText(getByPlaceholderText('auth.confirmPasswordPlaceholder'), 'NewPass1!');
      fireEvent.press(getByText('auth.changePassword'));

      await waitFor(() => {
        expect(mockNavigation.navigate).toHaveBeenCalledWith('Login');
      });
    });
  });
});
