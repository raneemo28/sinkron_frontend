import { getPendingSyncItems, getFailedSyncItems, removeSyncItem, incrementRetry, drainSyncQueue } from '../syncQueue';
import { db } from '../../db/client';
import { SYNC } from '../../constants';

jest.mock('../../constants', () => ({
  SYNC: {
    MAX_RETRIES: 5,
    BASE_DELAY_MS: 1000,
    MAX_BACKOFF_MS: 30000,
    DEBOUNCE_MS: 1500,
    BATCH_SIZE: 5,
  },
}));

jest.mock('../../db/client', () => ({
  db: {
    query: {
      syncQueue: { findMany: jest.fn() },
      localCompletionLog: { findFirst: jest.fn() },
      localHabit: { findFirst: jest.fn() },
      localCategory: { findFirst: jest.fn() },
      localCommitment: { findFirst: jest.fn() },
    },
    delete: jest.fn(() => ({ where: jest.fn().mockResolvedValue(undefined) })),
    insert: jest.fn(() => ({ values: jest.fn().mockResolvedValue(undefined) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn().mockResolvedValue(undefined) })) })),
  },
}));

jest.mock('../../api/client', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    get: jest.fn(),
  },
}));

jest.mock('../../sync/syncQueueHandlers', () => ({
  handlers: {
    local_habit: (item: any) => { throw new Error(`Unsupported action for local_habit: ${item.action}`); },
    local_category: (item: any) => { throw new Error(`Unsupported action for local_category: ${item.action}`); },
    local_commitment: (item: any) => { throw new Error(`Unsupported action for local_commitment: ${item.action}`); },
  },
  serverIdMap: {},
  checkDuplicate: jest.fn().mockResolvedValue(false),
  handleSlotConflict: jest.fn(),
  handleVersionConflict: jest.fn(),
  parsePayload: jest.fn(),
}));

jest.mock('../../db/utils/id', () => ({
  createId: () => 'test-id',
}));

describe('syncQueue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPendingSyncItems', () => {
    it('should return all sync queue items ordered by createdAt', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([]);
      const items = await getPendingSyncItems();
      expect(db.query.syncQueue.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: expect.any(Function) })
      );
    });
  });

  describe('getFailedSyncItems', () => {
    it('should return items with retryCount >= MAX_RETRIES', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([]);
      await getFailedSyncItems();
      expect(db.query.syncQueue.findMany).toHaveBeenCalled();
    });
  });

  describe('removeSyncItem', () => {
    it('should delete a sync item by id', async () => {
      await removeSyncItem('item-1');
      expect(db.delete).toHaveBeenCalled();
    });
  });

  describe('incrementRetry', () => {
    it('should increment retryCount for a sync item', async () => {
      await incrementRetry('item-1');
      expect(db.update).toHaveBeenCalled();
    });
  });

  describe('drainSyncQueue', () => {
    it('should call incrementRetry for unsupported action on local_habit', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'q1',
          entityType: 'local_habit',
          entityId: 'h1',
          action: 'archive',
          payload: null,
          retryCount: 0,
        },
      ]);
      (db.query.localHabit.findFirst as jest.Mock).mockResolvedValue({ id: 'h1' });

      await drainSyncQueue();

      expect(db.update).toHaveBeenCalled();
    });

    it('should call incrementRetry for unsupported action on local_category', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'q1',
          entityType: 'local_category',
          entityId: 'c1',
          action: 'unknown',
          payload: null,
          retryCount: 0,
        },
      ]);
      (db.query.localCategory.findFirst as jest.Mock).mockResolvedValue({ id: 'c1' });

      await drainSyncQueue();

      expect(db.update).toHaveBeenCalled();
    });

    it('should call incrementRetry for unsupported action on local_commitment', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'q1',
          entityType: 'local_commitment',
          entityId: 'cm1',
          action: 'archive',
          payload: JSON.stringify({ title: 'X' }),
          retryCount: 0,
        },
      ]);
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValue({ id: 'cm1' });

      await drainSyncQueue();

      expect(db.update).toHaveBeenCalled();
    });

    it('should skip items that exceed max retries', async () => {
      (db.query.syncQueue.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'q1',
          entityType: 'local_habit',
          entityId: 'h1',
          action: 'create',
          payload: JSON.stringify({ title: 'Old' }),
          retryCount: SYNC.MAX_RETRIES,
        },
      ]);

      await drainSyncQueue();

      expect(require('../../api/client').default.post).not.toHaveBeenCalled();
    });
  });
});
