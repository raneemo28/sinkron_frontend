import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import EditHabit from '../EditHabit';
import { getHabit, updateHabit } from '../../../db/repositories/habitRepository';
import { getCategories } from '../../../db/repositories/categoryRepository';

jest.mock('../../../db/repositories/habitRepository');
jest.mock('../../../db/repositories/categoryRepository');
jest.mock('../../../i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn() },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

jest.mock('@react-navigation/native-stack', () => ({
  NativeStackNavigationProp: () => ({}),
}));

const mockGetHabit = getHabit as jest.Mock;
const mockUpdateHabit = updateHabit as jest.Mock;
const mockGetCategories = getCategories as jest.Mock;

const mockNavigation = {
  goBack: jest.fn(),
} as any;

describe('EditHabit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHabit.mockResolvedValue({
      id: 'habit-1',
      title: 'Morning Walk',
      categoryId: 'cat-1',
      frequency: 'daily',
      planType: 'Consistent',
    });
    mockGetCategories.mockResolvedValue([
      { id: 'cat-1', name: 'Health' },
      { id: 'cat-2', name: 'Fitness' },
    ]);
  });

  it('should render loading when habit is null', async () => {
    mockGetHabit.mockResolvedValue(null);
    const { getByText } = render(<EditHabit route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    expect(getByText('common.loading')).toBeTruthy();
  });

  it('should render habit details when loaded', async () => {
    const { getByDisplayValue } = render(<EditHabit route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByDisplayValue('Morning Walk')).toBeTruthy();
    });
  });

  it('should call updateHabit and goBack on save', async () => {
    mockUpdateHabit.mockResolvedValue(undefined);
    const { getByDisplayValue, getByText } = render(<EditHabit route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    
    await waitFor(() => {
      expect(getByDisplayValue('Morning Walk')).toBeTruthy();
    });

    fireEvent.changeText(getByDisplayValue('Morning Walk'), 'Updated Walk');
    fireEvent.press(getByText('common.save'));

    await waitFor(() => {
      expect(mockUpdateHabit).toHaveBeenCalledWith('habit-1', {
        title: 'Updated Walk',
        categoryId: 'cat-1',
        frequency: 'daily',
        planType: 'Consistent',
      });
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should not save when title is empty', async () => {
    const { getByDisplayValue, getByText } = render(<EditHabit route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    
    await waitFor(() => {
      expect(getByDisplayValue('Morning Walk')).toBeTruthy();
    });

    fireEvent.changeText(getByDisplayValue('Morning Walk'), '   ');
    fireEvent.press(getByText('common.save'));

    expect(mockUpdateHabit).not.toHaveBeenCalled();
  });
});
