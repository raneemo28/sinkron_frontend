import { db } from '../client';
import { localBadge, localUserBadge } from '../schema';
import { eq, and } from 'drizzle-orm';
import {
  getAllBadges,
  getUserBadges,
  unlockBadge,
  syncBadgesFromBackend,
  checkAndUnlockBadges,
} from '../repositories/badgeRepository';
import { badgesApi } from '../../api/badges.api';

jest.mock('../client', () => ({
  db: {
    query: {
      localBadge: { findMany: jest.fn() },
      localUserBadge: { findFirst: jest.fn(), findMany: jest.fn() },
      localCompletionLog: { findMany: jest.fn() },
      localConversation: { findMany: jest.fn() },
      localEntryAnalysis: { findMany: jest.fn() },
      localStreak: { findMany: jest.fn() },
      globalStreak: { findFirst: jest.fn() },
    },
    insert: jest.fn(() => ({ values: jest.fn().mockResolvedValue(undefined) })),
  },
}));

jest.mock('../../api/badges.api', () => ({
  badgesApi: { list: jest.fn() },
}));

jest.mock('../utils/id', () => ({
  createId: () => 'test-id',
}));

const mockDb = db as any;

describe('badgeRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllBadges', () => {
    it('should return all badges', async () => {
      const badges = [{ id: '1', name: 'Badge 1' }];
      mockDb.query.localBadge.findMany.mockResolvedValue(badges);

      const result = await getAllBadges();
      expect(result).toEqual(badges);
      expect(mockDb.query.localBadge.findMany).toHaveBeenCalled();
    });
  });

  describe('getUserBadges', () => {
    it('should return user badges', async () => {
      const userBadges = [{ id: '1', userId: 'user-1', badgeId: 'badge-1' }];
      mockDb.query.localUserBadge.findMany.mockResolvedValue(userBadges);

      const result = await getUserBadges('user-1');
      expect(result).toEqual(userBadges);
    });
  });

  describe('unlockBadge', () => {
    it('should create user badge if not exists', async () => {
      mockDb.query.localUserBadge.findFirst.mockResolvedValue(null);
      mockDb.insert.mockReturnValue({
        values: jest.fn().mockResolvedValue(undefined),
      });

      const result = await unlockBadge('user-1', 'badge-1');

      expect(result).toEqual({ id: 'test-id', userId: 'user-1', badgeId: 'badge-1' });
      expect(mockDb.query.localUserBadge.findFirst).toHaveBeenCalledWith({
        where: and(eq(localUserBadge.userId, 'user-1'), eq(localUserBadge.badgeId, 'badge-1')),
      });
    });

    it('should return existing badge if already unlocked', async () => {
      const existing = { id: 'existing-id', userId: 'user-1', badgeId: 'badge-1' };
      mockDb.query.localUserBadge.findFirst.mockResolvedValue(existing);

      const result = await unlockBadge('user-1', 'badge-1');
      expect(result).toEqual(existing);
    });
  });

  describe('syncBadgesFromBackend', () => {
    it('should sync new badges from backend', async () => {
      mockDb.query.localBadge.findMany.mockResolvedValue([]);
      (badgesApi.list as jest.Mock).mockResolvedValue({
        data: [{ id: 'remote-1', name: 'Remote Badge' }],
      });

      await syncBadgesFromBackend();

      expect(mockDb.query.localBadge.findMany).toHaveBeenCalled();
      expect(mockDb.insert).toHaveBeenCalled();
    });
  });

  describe('checkAndUnlockBadges', () => {
    it('should unlock badges based on criteria', async () => {
      mockDb.query.localBadge.findMany.mockResolvedValue([
        { id: 'badge-1', criteria: 'complete_1_habit' },
      ]);
      mockDb.query.localUserBadge.findMany.mockResolvedValue([]);
      mockDb.query.localCompletionLog.findMany.mockResolvedValue([{ id: '1' }]);
      mockDb.query.localConversation.findMany.mockResolvedValue([]);
      mockDb.query.localEntryAnalysis.findMany.mockResolvedValue([]);
      mockDb.query.localStreak.findMany.mockResolvedValue([]);
      mockDb.query.globalStreak.findFirst.mockResolvedValue(null);

      const result = await checkAndUnlockBadges('user-1');

      expect(result).toContain('badge-1');
    });
  });
});