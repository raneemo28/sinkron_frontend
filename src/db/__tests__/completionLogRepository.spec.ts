import { db } from '../client';
import { localCompletionLog } from '../schema';
import { eq } from 'drizzle-orm';
import { getCompletionLogs } from '../repositories/completionLogRepository';

jest.mock('../client', () => ({
  db: {
    query: {
      localCompletionLog: { findMany: jest.fn() },
    },
  },
}));

const mockDb = db as any;

describe('completionLogRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return completion logs for a habit', async () => {
    const logs = [
      { id: '1', habitId: 'habit-1', date: '2024-01-01' },
      { id: '2', habitId: 'habit-1', date: '2024-01-02' },
    ];
    mockDb.query.localCompletionLog.findMany.mockResolvedValue(logs);

    const result = await getCompletionLogs('habit-1');
    expect(result).toEqual(logs);
    expect(mockDb.query.localCompletionLog.findMany).toHaveBeenCalledWith({
      where: eq(localCompletionLog.habitId, 'habit-1'),
    });
  });

  it('should return empty array when no logs exist', async () => {
    mockDb.query.localCompletionLog.findMany.mockResolvedValue([]);

    const result = await getCompletionLogs('habit-1');
    expect(result).toEqual([]);
  });
});