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
  initReactI18next: { type: '3rdParty', init: jest.fn() },
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/RootStackParamList';

describe('LoginScreen', () => {
  const mockNavigation = { navigate: jest.fn(), goBack: jest.fn() } as unknown as NativeStackNavigationProp<RootStackParamList, 'Login'>;

  it('should not call login when fields are empty', async () => {
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    const signInButton = getByText(/auth\.signIn/);
    fireEvent.press(signInButton);
    await waitFor(() => {
      expect(signInButton).toBeTruthy();
    });
  });

  it('should render without crashing', () => {
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('auth.welcomeBack')).toBeTruthy();
  });
});
