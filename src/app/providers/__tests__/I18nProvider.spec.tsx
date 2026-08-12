import { I18nProvider } from '../I18nProvider';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

jest.mock('../../../i18n', () => ({
  language: 'en',
  changeLanguage: jest.fn(),
  forceRTL: jest.fn(),
}));

describe('I18nProvider', () => {
  it('should render children', () => {
    const { getByText } = render(<I18nProvider><Text>Child</Text></I18nProvider>);
    expect(getByText('Child')).toBeTruthy();
  });
});