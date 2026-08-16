import React from 'react';
import { render } from '@testing-library/react-native';
import HabitList from '../HabitList';

jest.mock('../hooks/useHabits', () => ({
  useHabits: jest.fn(() => ({
    habits: [{ id: '1', title: 'Test Habit', frequency: 'daily', planType: 'Consistent', currentStreak: 0, scheduledTime: '09:00', duration: '15', categoryId: 'cat-1' }],
    loading: false,
    error: null,
    refetch: jest.fn(),
  })),
  completeHabitAction: jest.fn(),
}));

jest.mock('../../../sync/netListener', () => ({
  useNetListener: jest.fn(),
}));

jest.mock('../../../db/repositories/categoryRepository', () => ({
  getCategories: jest.fn(() => Promise.resolve([])),
}));

jest.mock('../../../db/repositories/habitRepository', () => ({
  getCompletionLogsForHabits: jest.fn(() => Promise.resolve({})),
  archiveHabit: jest.fn(),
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

describe('HabitList', () => {
  it('should render without crashing', () => {
    const { getByText } = render(<HabitList navigation={{ navigate: jest.fn() }} />);
    expect(getByText('habits.myHabits')).toBeTruthy();
  });

  it('should render habits', () => {
    const { getByText } = render(<HabitList navigation={{ navigate: jest.fn() }} />);
    expect(getByText('Test Habit')).toBeTruthy();
  });
});




