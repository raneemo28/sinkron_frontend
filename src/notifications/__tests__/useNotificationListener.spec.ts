import { useNotificationListener } from '../useNotificationListener';
import { renderHook } from '@testing-library/react-native';
import { useEffect } from 'react';

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';

describe('useNotificationListener', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should subscribe to notification events', () => {
    renderHook(() => useNotificationListener());
    expect(Notifications.addNotificationReceivedListener).toHaveBeenCalled();
    expect(Notifications.addNotificationResponseReceivedListener).toHaveBeenCalled();
  });

  it('should navigate to journal for journal reminder notifications', () => {
    const push = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ push });

    renderHook(() => useNotificationListener());

    const responseHandler = (Notifications.addNotificationResponseReceivedListener as unknown as jest.Mock).mock.calls[0][0];
    responseHandler({
      notification: {
        request: {
          content: {
            data: { type: 'journal_reminder', triggerReason: 'missed_habit_6pm_notification' },
          },
        },
      },
    });

    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/journal/ConversationScreen',
        params: expect.objectContaining({
          type: 'reflective_journal',
          triggerReason: 'missed_habit_6pm_notification',
        }),
      })
    );
  });

  it('should navigate to journal for missed habit notifications', () => {
    const push = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ push });

    renderHook(() => useNotificationListener());

    const responseHandler = (Notifications.addNotificationResponseReceivedListener as unknown as jest.Mock).mock.calls[0][0];
    responseHandler({
      notification: {
        request: {
          content: {
            data: { type: 'missed_habit_6pm_notification' },
          },
        },
      },
    });

    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/journal/ConversationScreen',
        params: expect.objectContaining({
          type: 'reflective_journal',
        }),
      })
    );
  });
});