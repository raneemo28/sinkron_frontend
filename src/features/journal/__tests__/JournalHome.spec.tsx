import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import JournalHome from '../JournalHome';
import { useSettingsStore } from '@/store/settingsStore';
import { useTranslation } from 'react-i18next';

jest.mock('@/store/settingsStore');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn(), t: (key: string, fallback?: string) => key },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));
jest.mock('react-i18next', () => ({
  useTranslation: jest.fn(() => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  })),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));
jest.mock('react-native-svg', () => ({
  Svg: 'Svg',
  Polyline: 'Polyline',
  Line: 'Line',
  Text: 'Text',
}));
jest.mock('@/db/client', () => ({
  db: {
    query: {
      localEntryAnalysis: { findMany: jest.fn(() => []) },
    },
  },
}));

const mockUseSettingsStore = useSettingsStore as jest.Mock;

const mockNavigation = {
  navigate: jest.fn(),
} as any;

describe('JournalHome', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSettingsStore.mockImplementation((selector) => {
      const state = { aiAccessEnabled: true, language: 'en', _loaded: true };
      return typeof selector === 'function' ? selector(state) : state;
    });
  });

  it('should render journal home', () => {
    const { getByText } = render(<JournalHome navigation={mockNavigation} />);
    expect(getByText('Journal & Reflection')).toBeTruthy();
  });

  it('should render Arabic text when language is ar', () => {
    const mock = jest.spyOn(require('react-i18next'), 'useTranslation');
    mock.mockReturnValue({
      t: (key: string, fallback?: string) => key,
      i18n: { language: 'ar' },
    });

    const { getByText } = render(<JournalHome navigation={mockNavigation} />);
    expect(getByText('المفكرة التأملية')).toBeTruthy();
  });

  it('should navigate to ConversationScreen when AI is enabled', () => {
    const { getByText } = render(<JournalHome navigation={mockNavigation} />);
    fireEvent.press(getByText('journal.newCheckin'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('ConversationScreen', { type: 'reflective_journal' });
  });

  it('should show alert when AI is disabled', () => {
    mockUseSettingsStore.mockImplementation((selector) => {
      const state = { aiAccessEnabled: false, language: 'en', _loaded: true };
      return typeof selector === 'function' ? selector(state) : state;
    });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { UNSAFE_root } = render(<JournalHome navigation={mockNavigation} />);
    function findOnPress(node: any): any {
      if (node.props?.onPress) return node;
      if (node.children) {
        for (const child of node.children) {
          const found = findOnPress(child);
          if (found) return found;
        }
      }
      return null;
    }
    const touchable = findOnPress(UNSAFE_root);
    touchable.props.onPress();

    expect(alertSpy).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('should render EmotionalTrend', () => {
    const { getByText } = render(<JournalHome navigation={mockNavigation} />);
    expect(getByText('dashboard.noEntriesYet')).toBeTruthy();
  });
});
