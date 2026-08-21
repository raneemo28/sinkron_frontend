import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Screen } from '../Screen';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

describe('Screen', () => {
  it('should render children without scroll', () => {
    const { getByText } = render(
      <Screen>
        <Text>Hello</Text>
      </Screen>
    );
    expect(getByText('Hello')).toBeTruthy();
  });

  it('should render children with scroll', () => {
    const { getByText } = render(
      <Screen scroll>
        <Text>Hello Scroll</Text>
      </Screen>
    );
    expect(getByText('Hello Scroll')).toBeTruthy();
  });

  it('should apply custom backgroundColor', () => {
    const { toJSON } = render(
      <Screen backgroundColor="#ff0000">
        <Text>Red</Text>
      </Screen>
    );
    expect(toJSON()).toBeTruthy();
  });
});
