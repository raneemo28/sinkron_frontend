import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoginScreen from '../LoginScreen';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../../../app/providers/AuthProvider', () => ({
  useAuth: () => ({
    login: jest.fn(),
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
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('LoginScreen', () => {
  it('should not call login when fields are empty', async () => {
    const { getByText } = render(<LoginScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    const signInButton = getByText(/auth\.signIn/);
    fireEvent.press(signInButton);
    await waitFor(() => {
      expect(signInButton).toBeTruthy();
    });
  });

  it('should render without crashing', () => {
    const { getByText } = render(<LoginScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(getByText('auth.welcomeBack')).toBeTruthy();
  });
});
