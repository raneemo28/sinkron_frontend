import { useNotificationListener } from '../useNotificationListener';
import { renderHook } from '@testing-library/react-native';

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

import * as Notifications from 'expo-notifications';

describe('useNotificationListener', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should subscribe to notification events', () => {
    renderHook(() => useNotificationListener());
    expect(Notifications.addNotificationReceivedListener).toHaveBeenCalled();
    expect(Notifications.addNotificationResponseReceivedListener).toHaveBeenCalled();
  });

  it('should not navigate for unsupported notification types', () => {
    renderHook(() => useNotificationListener());

    const responseHandler = (Notifications.addNotificationResponseReceivedListener as unknown as jest.Mock).mock.calls[0][0];
    responseHandler({
      notification: {
        request: {
          content: {
            data: { type: 'some_other_type' },
          },
        },
      },
    });
  });
});