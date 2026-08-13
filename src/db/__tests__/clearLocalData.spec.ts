import { clearAllLocalData, clearLocalDataExceptSession } from '../utils/clearLocalData';
import { db } from '../client';

jest.mock('../client', () => ({
  db: {
    transaction: jest.fn(),
  },
}));

describe('clearLocalData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should clear all data tables via transaction', async () => {
    const mockTx = { delete: jest.fn() };
    (db.transaction as jest.Mock).mockImplementation(async (cb) => {
      await cb(mockTx);
    });

    await clearAllLocalData();

    expect(db.transaction).toHaveBeenCalled();
    expect(mockTx.delete).toHaveBeenCalledTimes(12);
  });

  it('should clear all data tables except session via clearLocalDataExceptSession', async () => {
    const mockTx = { delete: jest.fn() };
    (db.transaction as jest.Mock).mockImplementation(async (cb) => {
      await cb(mockTx);
    });

    await clearLocalDataExceptSession();

    expect(mockTx.delete).toHaveBeenCalledTimes(12);
  });
});
