import { getHabits, getHabit, createHabit, archiveHabit, unarchiveHabit, deleteHabit, updateHabit, completeHabit, getCompletionLogs } from '../repositories/habitRepository';
import { db } from '../client';

jest.mock('../client', () => ({
  db: {
    query: {
      localHabit: { findMany: jest.fn(), findFirst: jest.fn() },
      localCompletionLog: { findMany: jest.fn() },
      localStreak: { findFirst: jest.fn() },
      localSession: { findFirst: jest.fn() },
    },
    insert: jest.fn(() => ({ values: jest.fn() })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn() })) })),
    delete: jest.fn(() => ({ where: jest.fn() })),
  },
}));

jest.mock('../utils/id', () => ({
  createId: () => 'test-id',
}));

jest.mock('../schema', () => ({
  localHabit: { name: 'local_habit', isDeleted: {}, id: {}, title: {}, frequency: {}, planType: {}, isArchived: {}, createdAt: {}, updatedAt: {} },
  localCategory: { name: 'local_category' },
  localCompletionLog: { name: 'local_completion_log', id: {}, habitId: {}, date: {} },
  localStreak: { name: 'local_streak' },
  syncQueue: { name: 'sync_queue' },
}));

jest.mock('drizzle-orm', () => ({ eq: jest.fn((a, b) => ({ a, b })) }));

describe('habitRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getHabits', () => {
    it('should call db.query.localHabit.findMany with isDeleted filter', async () => {
      (db.query.localHabit.findMany as jest.Mock).mockResolvedValue([]);
      await getHabits();
      expect(db.query.localHabit.findMany).toHaveBeenCalledWith({ where: expect.anything() });
    });
  });

  describe('getHabit', () => {
    it('should call db.query.localHabit.findFirst with id filter', async () => {
      (db.query.localHabit.findFirst as jest.Mock).mockResolvedValue(null);
      await getHabit('h1');
      expect(db.query.localHabit.findFirst).toHaveBeenCalled();
    });
  });

  describe('createHabit', () => {
    it('should insert a new habit and enqueue sync', async () => {
      (db.query.localHabit.findFirst as jest.Mock).mockResolvedValue({ id: 'test-id' });
      await createHabit({ title: 'Test Habit', frequency: 'daily', planType: 'Consistent' });
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('archiveHabit', () => {
    it('should set isDeleted to true', async () => {
      await archiveHabit('h1');
      expect(db.update).toHaveBeenCalled();
    });
  });

  describe('unarchiveHabit', () => {
    it('should set isDeleted to false', async () => {
      await unarchiveHabit('h1');
      expect(db.update).toHaveBeenCalled();
    });
  });

  describe('deleteHabit', () => {
    it('should delete the habit and enqueue delete sync', async () => {
      await deleteHabit('h1');
      expect(db.delete).toHaveBeenCalled();
    });
  });

  describe('updateHabit', () => {
    it('should update habit data and enqueue sync', async () => {
      (db.query.localHabit.findFirst as jest.Mock).mockResolvedValue({ id: 'test-id' });
      await updateHabit('h1', { title: 'Updated' });
      expect(db.update).toHaveBeenCalled();
    });
  });

  describe('completeHabit', () => {
    it('should insert a completion log and enqueue sync', async () => {
      (db.query.localCompletionLog.findMany as jest.Mock).mockResolvedValue([]);
      (db.query.localStreak.findFirst as jest.Mock).mockResolvedValue(null);
      (db.query.localSession.findFirst as jest.Mock).mockResolvedValue(null);
      const result = await completeHabit('h1', '2026-08-06');
      expect(result.id).toBe('test-id');
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('getCompletionLogs', () => {
    it('should query completion logs by habitId', async () => {
      (db.query.localCompletionLog.findMany as jest.Mock).mockResolvedValue([]);
      await getCompletionLogs('h1');
      expect(db.query.localCompletionLog.findMany).toHaveBeenCalled();
    });
  });
});