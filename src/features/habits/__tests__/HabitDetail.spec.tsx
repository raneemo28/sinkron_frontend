import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import HabitDetail from '../HabitDetail';
import { getHabit, archiveHabit, deleteHabit } from '@/db/repositories/habitRepository';

jest.mock('@/db/repositories/habitRepository');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn() },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

const mockGetHabit = getHabit as jest.Mock;
const mockArchiveHabit = archiveHabit as jest.Mock;
const mockDeleteHabit = deleteHabit as jest.Mock;

const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
} as any;

describe('HabitDetail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHabit.mockResolvedValue({
      id: 'habit-1',
      title: 'Morning Walk',
      frequency: 'daily',
      planType: 'Consistent',
      coreValue: 'Health',
    });
  });

  it('should render loading when habit is null', async () => {
    mockGetHabit.mockResolvedValue(null);
    const { getByText } = render(<HabitDetail route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    expect(getByText('common.loading')).toBeTruthy();
  });

  it('should render habit details when loaded', async () => {
    const { getByText } = render(<HabitDetail route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('Morning Walk')).toBeTruthy();
      expect(getByText('Health')).toBeTruthy();
    });
  });

  it('should navigate to EditHabit', async () => {
    const { getByText } = render(<HabitDetail route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('Morning Walk')).toBeTruthy();
    });
    fireEvent.press(getByText('habits.editHabit'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('EditHabit', { habitId: 'habit-1' });
  });

  it('should archive habit and go back', async () => {
    mockArchiveHabit.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<HabitDetail route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('Morning Walk')).toBeTruthy();
    });

    fireEvent.press(getByText('habits.archiveHabit'));

    await waitFor(() => {
      expect(mockArchiveHabit).toHaveBeenCalledWith('habit-1');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('should delete habit and go back', async () => {
    mockDeleteHabit.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<HabitDetail route={{ params: { habitId: 'habit-1' } }} navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('Morning Walk')).toBeTruthy();
    });

    fireEvent.press(getByText('common.delete'));

    await waitFor(() => {
      expect(mockDeleteHabit).toHaveBeenCalledWith('habit-1');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});
