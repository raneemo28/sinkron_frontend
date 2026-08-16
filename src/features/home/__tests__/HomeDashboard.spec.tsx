import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeDashboard from '../HomeDashboard';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../../habits/hooks/useHabits', () => {
  const mockHabits: any[] = [];
  return {
    useHabits: jest.fn(() => ({
      habits: mockHabits,
      loading: false,
      error: null,
      refetch: jest.fn(),
    })),
    completeHabitAction: jest.fn(),
  };
});

jest.mock('../../../design-system/FlameStreak', () => ({
  FlameStreak: () => null,
}));

jest.mock('../../../design-system/RingProgress', () => ({
  RingProgress: () => null,
}));

jest.mock('../../../i18n', () => ({
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
  default: {
    use: jest.fn(() => ({
      init: jest.fn(),
      changeLanguage: jest.fn(),
      language: 'ar',
      t: (key: string) => key,
    })),
  },
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'ar' } }),
}));

describe('HomeDashboard', () => {
  it('should render without crashing', () => {
    const { getByText } = render(<HomeDashboard navigation={{ navigate: jest.fn() }} />);
    expect(getByText('العادات اليومية')).toBeTruthy();
  });

  it('should show empty state when no habits', () => {
    const { getByText } = render(<HomeDashboard navigation={{ navigate: jest.fn() }} />);
    expect(getByText('لا توجد عادات حالياً. اضغط + لإضافة عادة جديدة.')).toBeTruthy();
  });
});



