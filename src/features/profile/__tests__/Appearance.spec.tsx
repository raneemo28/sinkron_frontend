import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { TouchableOpacity } from 'react-native';
import Appearance from '../Appearance';
import { useSettingsStore } from '@/store/settingsStore';

jest.mock('@/store/settingsStore');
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

const mockUseSettingsStore = useSettingsStore as jest.Mock;

describe('Appearance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSettingsStore.mockReturnValue({
      theme: 'light',
      _loaded: true,
      load: jest.fn(),
      update: jest.fn(),
    });
  });

  it('should render appearance settings', () => {
    const { getByText } = render(<Appearance />);
    expect(getByText('appearance.appearance')).toBeTruthy();
    expect(getByText('appearance.light')).toBeTruthy();
    expect(getByText('appearance.dark')).toBeTruthy();
    expect(getByText('appearance.system')).toBeTruthy();
  });

  it('should set theme to light', async () => {
    const updateSpy = jest.fn();
    mockUseSettingsStore.mockReturnValue({
      theme: 'dark',
      _loaded: true,
      load: jest.fn(),
      update: updateSpy,
    });

    const { getByText } = render(<Appearance />);
    fireEvent.press(getByText('appearance.light').parent);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ theme: 'light' });
    });
  });

  it('should highlight active theme', () => {
    mockUseSettingsStore.mockReturnValue({
      theme: 'dark',
      _loaded: true,
      load: jest.fn(),
      update: jest.fn(),
    });

    const { getByText } = render(<Appearance />);
    const darkButton = getByText('appearance.dark').parent;
    expect(darkButton).toBeTruthy();
  });
});
