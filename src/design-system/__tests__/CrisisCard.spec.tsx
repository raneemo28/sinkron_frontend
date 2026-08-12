import { CrisisCard } from '../CrisisCard';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'crisis.title': "We are here for you",
        'crisis.body': 'If you are in crisis, please reach out to a professional or a trusted person in your life.',
        'crisis.hotline': 'Emergency: 998 (UAE) / 112 (General)',
        'crisis.dismiss': 'I understand',
      };
      return translations[key] || key;
    },
  }),
}));

describe('CrisisCard', () => {
  it('should render crisis support content', () => {
    const { getByText } = render(<CrisisCard onDismiss={jest.fn()} />);
    expect(getByText('We are here for you')).toBeTruthy();
  });

  it('should render emergency contacts', () => {
    const { getByText } = render(<CrisisCard onDismiss={jest.fn()} />);
    expect(getByText('Emergency: 998 (UAE) / 112 (General)')).toBeTruthy();
  });

  it('should call onDismiss when I understand is pressed', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(<CrisisCard onDismiss={onDismiss} />);
    fireEvent.press(getByText('I understand'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});