import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { AppTabBar } from '../AppTabBar';
import { RootStackParamList } from '../RootStackParamList';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

describe('Navigation', () => {
  describe('RootStackParamList', () => {
    it('should include all auth screens', () => {
      const paramList: RootStackParamList = {
        Login: undefined,
        Register: undefined,
        ForgotPassword: undefined,
        ResetPassword: { token: 'test' },
        VerifyEmail: { token: 'test' },
        Consent: undefined,
        Main: undefined,
        Splash: undefined,
      };
      expect(paramList.Login).toBeUndefined();
      expect(paramList.ResetPassword.token).toBe('test');
    });

    it('should include all main tab screens', () => {
      const paramList: RootStackParamList = {
        HomeDashboard: undefined,
        HabitList: undefined,
        HabitDetail: { habitId: '1' },
        EditHabit: { habitId: '1' },
        ArchivedHabits: undefined,
        CategoryManager: undefined,
        JournalHome: undefined,
        ConversationScreen: { conversationId: '1' },
        SocraticLoopScreen: { conversationId: '1' },
        InsightsHome: undefined,
        Calendar: undefined,
        Badges: undefined,
        ProfileHome: undefined,
        AccountSettingsScreen: undefined,
        NotificationsScreen: undefined,
        PrivacyScreen: undefined,
        AppearanceScreen: undefined,
        DashboardRings: undefined,
        AIDebug: undefined,
      };
      expect(paramList.HabitDetail.habitId).toBe('1');
      expect(paramList.ConversationScreen.conversationId).toBe('1');
    });
  });

  describe('AppTabBar', () => {
    const defaultProps = {
      state: {
        routes: [
          { key: 'Home', name: 'Home' },
          { key: 'Habits', name: 'Habits' },
          { key: 'Journal', name: 'Journal' },
          { key: 'Insights', name: 'Insights' },
          { key: 'Profile', name: 'Profile' },
        ],
        index: 0,
      },
      descriptors: {
        Home: { options: { title: 'Home' } },
        Habits: { options: { title: 'Habits' } },
        Journal: { options: { title: 'Journal' } },
        Insights: { options: { title: 'Insights' } },
        Profile: { options: { title: 'Profile' } },
      },
      navigation: {
        emit: jest.fn(() => ({ defaultPrevented: false })),
        navigate: jest.fn(),
      },
    };

    it('should render all tabs', () => {
      const { getByText } = render(<AppTabBar {...defaultProps} />);
      expect(getByText('Home')).toBeTruthy();
      expect(getByText('Habits')).toBeTruthy();
      expect(getByText('Journal')).toBeTruthy();
      expect(getByText('Insights')).toBeTruthy();
      expect(getByText('Profile')).toBeTruthy();
    });

    it('should navigate when a non-focused tab is pressed', () => {
      const navigate = jest.fn();
      const emit = jest.fn(() => ({ defaultPrevented: false }));
      const props = {
        ...defaultProps,
        state: { ...defaultProps.state, index: 0 },
        navigation: { emit, navigate },
      };

      const { getByText } = render(<AppTabBar {...props} />);
      fireEvent.press(getByText('Habits'));
      expect(navigate).toHaveBeenCalledWith('Habits');
    });

    it('should not navigate when the focused tab is pressed', () => {
      const navigate = jest.fn();
      const emit = jest.fn(() => ({ defaultPrevented: false }));
      const props = {
        ...defaultProps,
        state: { ...defaultProps.state, index: 0 },
        navigation: { emit, navigate },
      };

      const { getByText } = render(<AppTabBar {...props} />);
      fireEvent.press(getByText('Home'));
      expect(navigate).not.toHaveBeenCalled();
    });

    it('should not navigate when tabPress event is prevented', () => {
      const navigate = jest.fn();
      const emit = jest.fn(() => ({ defaultPrevented: true }));
      const props = {
        ...defaultProps,
        state: { ...defaultProps.state, index: 0 },
        navigation: { emit, navigate },
      };

      const { getByText } = render(<AppTabBar {...props} />);
      fireEvent.press(getByText('Habits'));
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
