import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Privacy from '../Privacy';
import { useAuth } from '../../../app/providers/AuthProvider';
import { usersApi } from '../../../api/users.api';
import { clearLocalDataExceptSession } from '../../../db/utils/clearLocalData';

jest.mock('../../../app/providers/AuthProvider');
jest.mock('../../../api/users.api');
jest.mock('../../../db/utils/clearLocalData');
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
const mockUsersApi = usersApi as jest.Mock;
const mockClearLocalDataExceptSession = clearLocalDataExceptSession as jest.Mock;

describe('Privacy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      logout: jest.fn(),
    });
    mockClearLocalDataExceptSession.mockResolvedValue(undefined);
  });

  it('should render privacy screen', () => {
    const { getByText } = render(<Privacy />);
    expect(getByText('privacy.privacySecurity')).toBeTruthy();
  });

  it('should clear local data on confirmation', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<Privacy />);
    fireEvent.press(getByText('privacy.clearLocalCache'));

    await waitFor(() => {
      expect(mockClearLocalDataExceptSession).toHaveBeenCalled();
      expect(alertSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('should delete account on confirmation', async () => {
    mockUsersApi.deleteAccount.mockResolvedValue({ data: {} });
    const logoutSpy = jest.fn();
    mockUseAuth.mockReturnValue({
      logout: logoutSpy,
    });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(<Privacy />);
    fireEvent.press(getByText('privacy.deleteAccount'));

    await waitFor(() => {
      expect(mockUsersApi.deleteAccount).toHaveBeenCalledWith({ confirm: true });
      expect(logoutSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});