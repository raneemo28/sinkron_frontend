import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ErrorBoundary } from '../ErrorBoundary';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

describe('ErrorBoundary', () => {
  it('should render children when there is no error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <Text>Child Content</Text>
      </ErrorBoundary>
    );
    expect(getByText('Child Content')).toBeTruthy();
  });

  it('should render fallback when error is thrown', () => {
    const Fallback = () => <Text>Fallback UI</Text>;
    const Thrower = () => {
      throw new Error('Test error');
    };

    const { getByText } = render(
      <ErrorBoundary fallback={(error) => <Fallback />}>
        <Thrower />
      </ErrorBoundary>
    );
    expect(getByText('Fallback UI')).toBeTruthy();
  });

  it('should render default error UI when no fallback is provided', () => {
    const Thrower = () => {
      throw new Error('Default error');
    };

    const { getByText } = render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>
    );
    expect(getByText('Something went wrong')).toBeTruthy();
    expect(getByText('Default error')).toBeTruthy();
  });

  it('should render Try Again button', () => {
    const Thrower = () => {
      throw new Error('Reset error');
    };

    const { getByText } = render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>
    );
    expect(getByText('Try Again')).toBeTruthy();
  });
});
