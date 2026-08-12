import { Providers } from '../index';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { waitFor } from '@testing-library/react-native';

jest.mock('../../../i18n', () => ({
  initLanguage: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-font', () => ({
  useFonts: jest.fn(() => [true]),
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

jest.mock('../AuthProvider', () => ({
  AuthProvider: ({ children }: any) => <>{children}</>,
}));

jest.mock('../DBProvider', () => ({
  DBProvider: ({ children }: any) => <>{children}</>,
}));

jest.mock('../I18nProvider', () => ({
  I18nProvider: ({ children }: any) => <>{children}</>,
}));

jest.mock('../QueryClientProvider', () => ({
  AppQueryClientProvider: ({ children }: any) => <>{children}</>,
}));

describe('Providers', () => {
  it('should render children when fonts and language are ready', async () => {
    const { getByText } = render(
      <Providers><Text>Child</Text></Providers>
    );
    await waitFor(() => getByText('Child'));
  });
});