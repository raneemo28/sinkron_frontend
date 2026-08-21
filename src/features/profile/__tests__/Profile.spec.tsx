import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Profile from '../Profile';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useSettingsStore } from '../../../store/settingsStore';
import { usersApi } from '../../../api/users.api';
import { hasFailedSyncItems, clearFailedSyncItems } from '../../../sync/netListener';

jest.mock('../../../app/providers/AuthProvider');
jest.mock('../../../store/settingsStore');
jest.mock('../../../api/users.api');
jest.mock('../../../sync/netListener');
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

const mockUseAuth = useAuth as jest.Mock;
const mockUseSettingsStore = useSettingsStore as jest.Mock;
const mockUsersApi = usersApi as jest.Mock;
const mockHasFailedSyncItems = hasFailedSyncItems as jest.Mock;
const mockClearFailedSyncItems = clearFailedSyncItems as jest.Mock;

const mockNavigation = {
  navigate: jest.fn(),
} as any;

describe('Profile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1', name: 'John Doe', email: 'john@example.com' },
      logout: jest.fn(),
    });
    mockUseSettingsStore.mockReturnValue({
      language: 'en',
      _loaded: true,
      load: jest.fn(),
      update: jest.fn(),
    });
    mockHasFailedSyncItems.mockResolvedValue(false);
    mockUsersApi.getProfile.mockResolvedValue({ data: { name: 'John Doe' } });
  });

  it('should render profile', async () => {
    const { getByText } = render(<Profile navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('John Doe')).toBeTruthy();
    });
  });

  it('should show sync banner when sync failed', async () => {
    mockHasFailedSyncItems.mockResolvedValue(true);
    const { getByText } = render(<Profile navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('profile.syncFailedBanner')).toBeTruthy();
    });
  });

  it('should navigate to AccountSettingsScreen', async () => {
    const { getByText } = render(<Profile navigation={mockNavigation} />);
    fireEvent.press(getByText('profile.accountSettings'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('AccountSettingsScreen');
  });

  it('should navigate to PrivacyScreen', async () => {
    const { getByText } = render(<Profile navigation={mockNavigation} />);
    fireEvent.press(getByText('profile.privacy'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('PrivacyScreen');
  });

  it('should navigate to AppearanceScreen', async () => {
    const { getByText } = render(<Profile navigation={mockNavigation} />);
    fireEvent.press(getByText('profile.appearance'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('AppearanceScreen');
  });

  it('should change language', async () => {
    const updateSpy = jest.fn();
    mockUseSettingsStore.mockReturnValue({
      language: 'en',
      _loaded: true,
      load: jest.fn(),
      update: updateSpy,
    });

    const { getByText } = render(<Profile navigation={mockNavigation} />);
    fireEvent.press(getByText('profile.switchToArabic'));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ language: 'ar' });
    });
  });

  it('should retry sync', async () => {
    mockHasFailedSyncItems.mockResolvedValue(true);
    mockClearFailedSyncItems.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<Profile navigation={mockNavigation} />);
    await waitFor(() => {
      expect(getByText('profile.syncFailedBanner')).toBeTruthy();
    });

    fireEvent.press(getByText('profile.retry'));

    await waitFor(() => {
      expect(mockClearFailedSyncItems).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('should delete account', async () => {
    mockUsersApi.deleteAccount.mockResolvedValue({ data: {} });
    const logoutSpy = jest.fn();
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1', name: 'John Doe', email: 'john@example.com' },
      logout: logoutSpy,
    });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<Profile navigation={mockNavigation} />);
    fireEvent.press(getByText('profile.deleteAccount'));

    await waitFor(() => {
      expect(mockUsersApi.deleteAccount).toHaveBeenCalledWith({ confirm: true });
      expect(logoutSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});