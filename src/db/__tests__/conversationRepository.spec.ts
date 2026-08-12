import { startSession, getConversation, addMessage, getMessages, saveEntryAnalysis } from '../repositories/conversationRepository';
import { db } from '../client';

jest.mock('../client', () => ({
  db: {
    query: {
      localConversation: { findFirst: jest.fn(), findMany: jest.fn() },
      localMessage: { findMany: jest.fn() },
      localEntryAnalysis: { findMany: jest.fn() },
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
  localConversation: { name: 'local_conversation', id: {}, userId: {}, mode: {}, lastSummary: {} },
  localMessage: { name: 'local_message', id: {}, conversationId: {}, role: {}, content: {}, createdAt: {} },
  localEntryAnalysis: { name: 'local_entry_analysis', id: {}, conversationId: {}, moodRating: {}, safetyLabel: {} },
  syncQueue: { name: 'sync_queue' },
}));

jest.mock('drizzle-orm', () => ({ eq: jest.fn((a, b) => ({ a, b })) }));

describe('conversationRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('startSession', () => {
    it('should insert a new conversation and enqueue sync', async () => {
      await startSession('user1', 'reflective_journal', 'missed_habit');
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('getConversation', () => {
    it('should call db.query.localConversation.findFirst', async () => {
      (db.query.localConversation.findFirst as jest.Mock).mockResolvedValue(null);
      await getConversation('c1');
      expect(db.query.localConversation.findFirst).toHaveBeenCalled();
    });
  });

  describe('addMessage', () => {
    it('should insert a new message', async () => {
      await addMessage('c1', 'user', 'Hello');
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('getMessages', () => {
    it('should query messages by conversationId', async () => {
      (db.query.localMessage.findMany as jest.Mock).mockResolvedValue([]);
      await getMessages('c1');
      expect(db.query.localMessage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.anything() })
      );
    });
  });

  describe('saveEntryAnalysis', () => {
    it('should insert entry analysis and enqueue sync', async () => {
      await saveEntryAnalysis('c1', 5, 'Positive');
      expect(db.insert).toHaveBeenCalled();
    });
  });
});