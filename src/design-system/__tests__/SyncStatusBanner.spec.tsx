import { SyncStatusBanner } from '../SyncStatusBanner';
import { render, act } from '@testing-library/react-native';
import React from 'react';
import NetInfo from '@react-native-community/netinfo';

jest.mock('../../sync/syncQueue', () => ({
  drainSyncQueue: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@react-native-community/netinfo', () => {
  let listener: ((state: any) => void) | null = null;
  return {
    addEventListener: jest.fn((cb) => {
      listener = cb;
      cb({ isConnected: true });
      return jest.fn();
    }),
    __setConnected: (connected: boolean) => {
      if (listener) listener({ isConnected: connected });
    },
  };
});

describe('SyncStatusBanner', () => {
  it('should render null when online and no sync failure', () => {
    const { toJSON } = render(<SyncStatusBanner />);
    expect(toJSON()).toBeNull();
  });

  it('should render OfflineBanner when offline', () => {
    (NetInfo.addEventListener as jest.Mock).mockClear();
    const { getByText } = render(<SyncStatusBanner />);
    const callback = (NetInfo.addEventListener as jest.Mock).mock.calls[0][0];
    act(() => {
      callback({ isConnected: false });
    });
    expect(getByText('You are offline — changes will sync when connected')).toBeTruthy();
  });
});