import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Badges from '../Badges';
import { getAllBadges, getUserBadges, checkAndUnlockBadges } from '../../../db/repositories/badgeRepository';
import { useAuth } from '../../../app/providers/AuthProvider';

jest.mock('../../../db/repositories/badgeRepository');
jest.mock('../../../app/providers/AuthProvider');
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

const mockGetAllBadges = getAllBadges as jest.Mock;
const mockGetUserBadges = getUserBadges as jest.Mock;
const mockCheckAndUnlockBadges = checkAndUnlockBadges as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

describe('Badges', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllBadges.mockResolvedValue([
      { id: 'badge-1', name: 'First Step', description: 'Complete your first habit', icon: 'star' },
    ]);
    mockGetUserBadges.mockResolvedValue([]);
    mockCheckAndUnlockBadges.mockResolvedValue([]);
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1' },
    });
  });

  it('should render badges', async () => {
    const { getByText } = render(<Badges />);
    await waitFor(() => {
      expect(getByText('First Step')).toBeTruthy();
    });
  });

  it('should show check unlocks button', () => {
    const { getByText } = render(<Badges />);
    expect(getByText('badges.check')).toBeTruthy();
  });

  it('should call checkAndUnlockBadges when pressed', async () => {
    mockCheckAndUnlockBadges.mockResolvedValue(['badge-1']);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText } = render(<Badges />);
    fireEvent.press(getByText('badges.check'));

    await waitFor(() => {
      expect(mockCheckAndUnlockBadges).toHaveBeenCalledWith('user-1');
    });

    alertSpy.mockRestore();
  });

  it('should show alert when new badges are unlocked', async () => {
    mockCheckAndUnlockBadges.mockResolvedValue(['badge-1']);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText } = render(<Badges />);
    fireEvent.press(getByText('badges.check'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});