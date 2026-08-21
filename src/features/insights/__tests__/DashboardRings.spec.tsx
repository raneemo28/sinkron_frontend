import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import DashboardRings from '../DashboardRings';
import { getHabits, getCompletionLogs, getStreak } from '../../../db/repositories/habitRepository';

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
const mockGetCompletionLogs = getCompletionLogs as jest.Mock;
const mockGetStreak = getStreak as jest.Mock;

describe('DashboardRings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHabits.mockResolvedValue([
      { id: 'habit-1', title: 'Walk', frequency: 'daily' },
    ]);
    mockGetCompletionLogs.mockResolvedValue([]);
    mockGetStreak.mockResolvedValue({ currentStreak: 0, bestStreak: 0 });
  });

  it('should render dashboard', async () => {
    const { getByText } = render(<DashboardRings navigation={{ navigate: jest.fn() }} />);
    await waitFor(() => {
      expect(getByText('dashboard.dashboard')).toBeTruthy();
    });
  });

  it('should render habits', async () => {
    const { getByText } = render(<DashboardRings navigation={{ navigate: jest.fn() }} />);
    await waitFor(() => {
      expect(getByText('Walk')).toBeTruthy();
    });
  });

  it('should switch range', async () => {
    const { getByText } = render(<DashboardRings navigation={{ navigate: jest.fn() }} />);
    await waitFor(() => {
      expect(getByText('Walk')).toBeTruthy();
    });

    fireEvent.press(getByText('dashboard.monthly'));
    expect(mockGetCompletionLogs).toHaveBeenCalledWith('habit-1');
  });

  it('should show empty state when no habits', async () => {
    mockGetHabits.mockResolvedValue([]);
    const { getByText } = render(<DashboardRings navigation={{ navigate: jest.fn() }} />);
    await waitFor(() => {
      expect(getByText('dashboard.dashboard')).toBeTruthy();
    });
  });
});
