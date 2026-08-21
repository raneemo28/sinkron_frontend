import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert, TouchableOpacity } from 'react-native';
import AccountSettings from '../AccountSettings';
import { useAuth } from '@/app/providers/AuthProvider';
import { useSettingsStore } from '@/store/settingsStore';
import { usersApi } from '@/api/users.api';

jest.mock('@/app/providers/AuthProvider');
jest.mock('@/store/settingsStore');
jest.mock('@/api/users.api');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn(), t: (key: string, fallback?: string) => key },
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

const mockUseAuth = useAuth as jest.Mock;
const mockUseSettingsStore = useSettingsStore as jest.Mock;
const mockUsersApi = usersApi as jest.Mock;

describe('AccountSettings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1', name: 'John Doe', email: 'john@example.com' },
    });
    mockUseSettingsStore.mockReturnValue({
      aiAccessEnabled: true,
      notificationsEnabled: true,
      _loaded: true,
      load: jest.fn(),
      update: jest.fn(),
    });
    mockUsersApi.updateSettings.mockResolvedValue({ data: {} });
  });

  it('should render account settings', () => {
    const { getByText } = render(<AccountSettings />);
    expect(getByText('John Doe')).toBeTruthy();
    expect(getByText('john@example.com')).toBeTruthy();
  });

  it('should toggle AI access', async () => {
    const updateSpy = jest.fn();
    mockUseSettingsStore.mockReturnValue({
      aiAccessEnabled: true,
      notificationsEnabled: true,
      _loaded: true,
      load: jest.fn(),
      update: updateSpy,
    });

    const { UNSAFE_root } = render(<AccountSettings />);
    function findToggle(node: any): any {
      if (node.props?.onPress) return node;
      if (node.children) {
        for (const child of node.children) {
          const found = findToggle(child);
          if (found) return found;
        }
      }
      return null;
    }
    const toggle = findToggle(UNSAFE_root);
    expect(toggle).toBeTruthy();
    toggle.props.onPress();
  });

  it('should save settings', async () => {
    const updateSpy = jest.fn();
    mockUseSettingsStore.mockReturnValue({
      aiAccessEnabled: false,
      notificationsEnabled: false,
      _loaded: true,
      load: jest.fn(),
      update: updateSpy,
    });

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText } = render(<AccountSettings />);
    fireEvent.press(getByText('accountSettings.saveChanges'));

    await waitFor(() => {
      expect(mockUsersApi.updateSettings).toHaveBeenCalledWith({
        aiAccessEnabled: false,
        notificationsEnabled: false,
      });
      expect(alertSpy).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});
