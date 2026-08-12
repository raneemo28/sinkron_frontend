import { useNetListener, hasFailedSyncItems, clearFailedSyncItems } from '../netListener';
import * as syncQueueModule from '../syncQueue';
import { renderHook } from '@testing-library/react-native';

jest.mock('../syncQueue', () => ({
  drainSyncQueue: jest.fn(),
  getFailedSyncItems: jest.fn(),
}));

jest.mock('../../db/client', () => ({
  db: { delete: jest.fn(() => ({ where: jest.fn() })) },
}));

jest.mock('../../db/schema', () => ({
  syncQueue: { name: 'sync_queue', id: {} },
}));

jest.mock('drizzle-orm', () => ({ eq: jest.fn((a, b) => ({ a, b })) }));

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

describe('netListener', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should subscribe to NetInfo network events', () => {
    const { unmount } = renderHook(() => useNetListener());
    const NetInfo = require('@react-native-community/netinfo');
    expect(NetInfo.addEventListener).toHaveBeenCalled();
    unmount();
  });

  it('should drain sync queue when network reconnects', async () => {
    const NetInfo = require('@react-native-community/netinfo');

    (syncQueueModule.drainSyncQueue as jest.Mock).mockResolvedValue(undefined);

    const { unmount } = renderHook(() => useNetListener());
    (NetInfo as any).__setConnected(true);

    jest.advanceTimersByTime(1500);

    expect(syncQueueModule.drainSyncQueue).toHaveBeenCalled();
    unmount();
  });
});

describe('hasFailedSyncItems', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when failed items exist', async () => {
    (syncQueueModule.getFailedSyncItems as jest.Mock).mockResolvedValue([{ id: '1' }]);
    const result = await hasFailedSyncItems();
    expect(result).toBe(true);
  });

  it('should return false when no failed items exist', async () => {
    (syncQueueModule.getFailedSyncItems as jest.Mock).mockResolvedValue([]);
    const result = await hasFailedSyncItems();
    expect(result).toBe(false);
  });
});

describe('clearFailedSyncItems', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should remove all failed sync items', async () => {
    (syncQueueModule.getFailedSyncItems as jest.Mock).mockResolvedValue([
      { id: '1' },
      { id: '2' },
    ]);

    await clearFailedSyncItems();

    expect(syncQueueModule.getFailedSyncItems).toHaveBeenCalled();
  });
});
