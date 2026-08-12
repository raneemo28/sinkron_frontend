import { getCommitments, createCommitment, deleteCommitment, updateCommitment } from '../repositories/commitmentRepository';
import { db } from '../client';

const valuesCalls: any[][] = [];

jest.mock('../client', () => ({
  db: {
    query: {
      localCommitment: { findMany: jest.fn(), findFirst: jest.fn() },
    },
    insert: jest.fn((table: any) => {
      const captured: any = {};
      const valuesFn = jest.fn((data: any) => {
        captured.data = data;
        return data;
      });
      valuesCalls.push([table, captured]);
      return { values: valuesFn };
    }),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn() })) })),
    delete: jest.fn(() => ({ where: jest.fn() })),
  },
}));

jest.mock('../utils/id', () => ({
  createId: () => 'test-id',
}));

jest.mock('../schema', () => ({
  localCommitment: { name: 'local_commitment', id: {}, habitId: {}, startTime: {}, endTime: {}, daysOfWeek: {} },
  syncQueue: { name: 'sync_queue' },
}));

jest.mock('drizzle-orm', () => ({ eq: jest.fn((a, b) => ({ a, b })) }));

describe('commitmentRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    valuesCalls.length = 0;
  });

  describe('getCommitments', () => {
    it('should call db.query.localCommitment.findMany', async () => {
      (db.query.localCommitment.findMany as jest.Mock).mockResolvedValue([]);
      await getCommitments();
      expect(db.query.localCommitment.findMany).toHaveBeenCalled();
    });
  });

  describe('createCommitment', () => {
    it('should insert a new commitment and enqueue create sync', async () => {
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValue(null);
      await createCommitment({ title: 'Test', habitId: 'h1', startTime: '09:00', endTime: '10:00', daysOfWeek: 'mon,wed,fri' });
      expect(db.insert).toHaveBeenCalledTimes(2);
    });

    it('should compute duration and map fields for backend payload', async () => {
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValue(null);
      await createCommitment({ title: 'Test', startTime: '09:00', endTime: '11:00', daysOfWeek: 'mon' });
      const syncQueueCall = valuesCalls.find(([table]) => table?.name === 'sync_queue');
      expect(syncQueueCall).toBeDefined();
      const outerPayload = syncQueueCall![1].data;
      expect(outerPayload.entityType).toBe('local_commitment');
      expect(outerPayload.action).toBe('create');
      expect(outerPayload.entityId).toBe('test-id');
      const innerPayload = JSON.parse(outerPayload.payload);
      expect(innerPayload.title).toBe('Test');
      expect(innerPayload.scheduledTime).toBe('09:00');
      expect(innerPayload.duration).toBe(120);
      expect(innerPayload.daysOfWeek).toBe('mon');
      expect(innerPayload.intensity).toBe(1);
    });
  });

  describe('deleteCommitment', () => {
    it('should delete the commitment and enqueue delete sync', async () => {
      await deleteCommitment('c1');
      expect(db.delete).toHaveBeenCalled();
    });
  });

  describe('updateCommitment', () => {
    it('should update commitment data with sync payload and enqueue update sync', async () => {
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValue({
        id: 'c1',
        title: 'Old',
        startTime: '09:00',
        endTime: '10:00',
        daysOfWeek: 'mon',
      });
      await updateCommitment('c1', { title: 'Updated' });
      expect(db.update).toHaveBeenCalled();
    });

    it('should compute duration from startTime and endTime', async () => {
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValue({
        id: 'c1',
        title: 'Test',
        startTime: '09:00',
        endTime: '11:00',
        daysOfWeek: 'mon',
      });
      await updateCommitment('c1', { startTime: '10:00', endTime: '11:30' });
      const syncQueueCall = valuesCalls.find(([table]) => table?.name === 'sync_queue');
      const outerPayload = syncQueueCall![1].data;
      expect(outerPayload.entityType).toBe('local_commitment');
      expect(outerPayload.action).toBe('update');
      expect(outerPayload.entityId).toBe('c1');
      const innerPayload = JSON.parse(outerPayload.payload);
      expect(innerPayload.scheduledTime).toBe('10:00');
      expect(innerPayload.duration).toBe(90);
    });

    it('should return the updated commitment record', async () => {
      const updatedRecord = { id: 'c1', title: 'Updated', startTime: '09:00', endTime: '10:00', daysOfWeek: 'mon' };
      (db.query.localCommitment.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'c1',
        title: 'Old',
        startTime: '09:00',
        endTime: '10:00',
        daysOfWeek: 'mon',
      }).mockResolvedValueOnce(updatedRecord);
      const result = await updateCommitment('c1', { title: 'Updated' });
      expect(result).toEqual(updatedRecord);
    });
  });
});