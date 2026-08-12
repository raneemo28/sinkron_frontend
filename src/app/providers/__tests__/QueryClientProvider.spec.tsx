import { AppQueryClientProvider } from '../QueryClientProvider';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

jest.mock('@tanstack/react-query', () => ({
  QueryClient: jest.fn(() => ({})),
  QueryClientProvider: ({ children }: any) => <>{children}</>,
}));

describe('AppQueryClientProvider', () => {
  it('should render children', () => {
    const { getByText } = render(
      <AppQueryClientProvider><Text>Child</Text></AppQueryClientProvider>
    );
    expect(getByText('Child')).toBeTruthy();
  });
});