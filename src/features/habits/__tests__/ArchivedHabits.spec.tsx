import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import ArchivedHabits from '../ArchivedHabits';
import { getHabits, deleteHabit, unarchiveHabit } from '../../../db/repositories/habitRepository';

jest.mock('../../../db/repositories/habitRepository');
jest.mock('../../../i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn() },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
  }),
}));

const mockGetHabits = getHabits as jest.Mock;
const mockDeleteHabit = deleteHabit as jest.Mock;
const mockUnarchiveHabit = unarchiveHabit as jest.Mock;

const mockNavigation = {
  navigate: jest.fn(),
} as any;

describe('ArchivedHabits', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHabits.mockResolvedValue([
      { id: 'habit-1', title: 'Old Habit', frequency: 'daily', planType: 'Consistent', isDeleted: true },
    ]);
  });

  it('should render archived habits', async () => {
    const { getByText } = render(<ArchivedHabits navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('Old Habit')).toBeTruthy();
    });
  });

  it('should restore a habit', async () => {
    mockUnarchiveHabit.mockResolvedValue(undefined);
    const { getByText, getAllByRole } = render(<ArchivedHabits navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Old Habit')).toBeTruthy();
    });

    const buttons = getAllByRole('button');
    fireEvent.press(buttons[0]);

    await waitFor(() => {
      expect(mockUnarchiveHabit).toHaveBeenCalledWith('habit-1');
    });
  });

  it('should show delete confirmation', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { getByText, getAllByRole } = render(<ArchivedHabits navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Old Habit')).toBeTruthy();
    });

    const buttons = getAllByRole('button');
    fireEvent.press(buttons[1]);

    expect(alertSpy).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('should permanently delete habit on confirmation', async () => {
    mockDeleteHabit.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText, getAllByRole } = render(<ArchivedHabits navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Old Habit')).toBeTruthy();
    });

    const buttons = getAllByRole('button');
    fireEvent.press(buttons[1]);

    await waitFor(() => {
      expect(mockDeleteHabit).toHaveBeenCalledWith('habit-1');
    });

    alertSpy.mockRestore();
  });

  it('should show empty state when no archived habits', async () => {
    mockGetHabits.mockResolvedValue([]);
    const { getByText } = render(<ArchivedHabits navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('habits.noArchivedHabits')).toBeTruthy();
    });
  });
});
