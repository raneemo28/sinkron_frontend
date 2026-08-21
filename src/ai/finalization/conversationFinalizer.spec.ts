import { ConversationFinalizer, IConversationFinalizer } from './conversationFinalizer';
import { localConversation, localMessage, localEntryAnalysis } from '../../db/schema';
import { eq, inArray } from 'drizzle-orm';
import { categoriesApi } from '../../api/categories.api';
import { conversationsApi } from '../../api/conversations.api';
import { getCategories } from '../../db/repositories/categoryRepository';
import { createHabit } from '../../db/repositories/habitRepository';

jest.mock('../../db/client', () => ({
  db: {
    query: {
      localConversation: { findFirst: jest.fn() },
      localMessage: { findMany: jest.fn() },
      localEntryAnalysis: { findMany: jest.fn() },
    },
    update: jest.fn(() => ({ 
      set: jest.fn(() => ({ 
        where: jest.fn().mockResolvedValue(undefined) 
      })) 
    })),
  },
}));

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  inArray: jest.fn(),
}));

jest.mock('../../api/categories.api');
jest.mock('../../api/conversations.api');
jest.mock('../../db/repositories/categoryRepository');
jest.mock('../../db/repositories/habitRepository');

const mockDb = require('../../db/client').db;
const mockEq = require('drizzle-orm').eq;
const mockInArray = require('drizzle-orm').inArray;

describe('ConversationFinalizer', () => {
  let finalizer: IConversationFinalizer;

  beforeEach(() => {
    jest.clearAllMocks();
    finalizer = new ConversationFinalizer();
  });

  describe('finalize', () => {
    it('should return early when conversation is not found', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue(null);

      await finalizer.finalize('conv-1', 'reflective_journal');

      expect(mockDb.query.localConversation.findFirst).toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
    });

    it('should finalize socratic_questioning conversation', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","category_id":"cat-1","commitment":true,"schedule":{"scheduled_time":"7:30 AM","duration_minutes":15,"days_of_week":"mon,tue,wed"}}' },
      ]);
      (categoriesApi.create as jest.Mock).mockResolvedValue({ data: { id: 'cat-1' } });

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should finalize reflective_journal conversation', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1', serverId: 'server-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([{ id: 'msg-1' }]);
      mockDb.query.localEntryAnalysis.findMany.mockResolvedValue([
        { moodRating: 0.5, emotionDetected: 'Neutral', cbtTechniqueSuggested: 'Journaling' },
      ]);

      await finalizer.finalize('conv-1', 'reflective_journal');

      expect(conversationsApi.finalizeSession).toHaveBeenCalledWith('server-1', [
        { moodRating: 0.5, toneTag: 'Neutral', cbtTechnique: 'Journaling' },
      ]);
    });

    it('should throw when reflective_journal conversation has no serverId', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1', serverId: null });

      await expect(finalizer.finalize('conv-1', 'reflective_journal')).rejects.toThrow(
        'Conversation not yet synced to backend; cannot finalize'
      );
    });

    it('should mark conversation as finalized', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(mockDb.update).toHaveBeenCalled();
    });
  });

  describe('finalizeSocratic', () => {
    it('should return early when no assistant message exists', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([{ id: 'msg-1', role: 'user', content: 'hi' }]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).not.toHaveBeenCalled();
    });

    it('should return early when JSON cannot be parsed', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: 'no json here' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).not.toHaveBeenCalled();
    });

    it('should return early when habit_title is missing', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"core_value":"Health"}' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).not.toHaveBeenCalled();
    });

    it('should return early when core_value is missing', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","category_id":"cat-1"}' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).not.toHaveBeenCalled();
    });

    it('should create default category when no categories exist', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","commitment":false}' },
      ]);
      (getCategories as jest.Mock).mockResolvedValue([]);
      (categoriesApi.create as jest.Mock).mockResolvedValue({ data: { id: 'default-cat' } });

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(categoriesApi.create).toHaveBeenCalledWith({ name: 'Default' });
      expect(createHabit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'default-cat' })
      );
    });

    it('should use first existing category when category_id is not provided', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","commitment":false}' },
      ]);
      (getCategories as jest.Mock).mockResolvedValue([{ id: 'cat-1', name: 'Health' }]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'cat-1' })
      );
    });

    it('should use provided category_id directly', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","category_id":"cat-2","commitment":false}' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'cat-2' })
      );
    });

    it('should create habit with commitment details when commitment is true', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","category_id":"cat-1","commitment":true,"commitment_intensity":5,"schedule":{"scheduled_time":"7:30 AM","duration_minutes":15,"days_of_week":"mon,tue,wed"}}' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Walk',
          frequency: 'daily',
          planType: 'Consistent',
          coreValue: 'Health',
          scheduledTime: '07:30',
          duration: '15',
          intensity: 5,
          daysOfWeek: 'mon,tue,wed',
        })
      );
    });

    it('should omit schedule fields when commitment is false', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([
        { id: 'msg-1', role: 'assistant', content: '{"habit_title":"Walk","core_value":"Health","plan_type":"Consistent","category_id":"cat-1","commitment":false}' },
      ]);

      await finalizer.finalize('conv-1', 'socratic_questioning');

      expect(createHabit).toHaveBeenCalledWith(
        expect.objectContaining({
          scheduledTime: undefined,
          duration: undefined,
          intensity: undefined,
          daysOfWeek: undefined,
        })
      );
    });
  });

  describe('finalizeReflectiveJournal', () => {
    it('should return early when no messages exist', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1', serverId: 'server-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([]);

      await finalizer.finalize('conv-1', 'reflective_journal');

      expect(mockDb.query.localEntryAnalysis.findMany).not.toHaveBeenCalled();
      expect(conversationsApi.finalizeSession).not.toHaveBeenCalled();
    });

    it('should call conversationsApi.finalizeSession with entry analyses', async () => {
      mockDb.query.localConversation.findFirst.mockResolvedValue({ id: 'conv-1', serverId: 'server-1' });
      mockDb.query.localMessage.findMany.mockResolvedValue([{ id: 'msg-1' }]);
      mockDb.query.localEntryAnalysis.findMany.mockResolvedValue([
        { moodRating: 0.7, emotionDetected: 'Positive', cbtTechniqueSuggested: 'Gratitude' },
      ]);

      await finalizer.finalize('conv-1', 'reflective_journal');

      expect(conversationsApi.finalizeSession).toHaveBeenCalledWith('server-1', [
        { moodRating: 0.7, toneTag: 'Positive', cbtTechnique: 'Gratitude' },
      ]);
    });
  });
});
