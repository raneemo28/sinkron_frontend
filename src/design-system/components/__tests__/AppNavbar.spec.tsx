import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AppNavbar } from '../AppNavbar';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

describe('AppNavbar', () => {
  it('should render title', () => {
    const { getByText } = render(<AppNavbar title="Test Title" />);
    expect(getByText('Test Title')).toBeTruthy();
  });

  it('should not render back button when showBack is false', () => {
    const { queryByText } = render(<AppNavbar title="Title" showBack={false} />);
    expect(queryByText('\u2190')).toBeNull();
  });

  it('should render back button when showBack is true', () => {
    const { getByText } = render(<AppNavbar title="Title" showBack={true} />);
    expect(getByText('\u2190')).toBeTruthy();
  });

  it('should render right slot', () => {
    const { getByText } = render(
      <AppNavbar title="Title" rightSlot={<Text>Right</Text>} />
    );
    expect(getByText('Right')).toBeTruthy();
  });
});
