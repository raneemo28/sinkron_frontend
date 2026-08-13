import { LlmService } from '../mockLlmService';

describe('MockLlmService', () => {
  let service: LlmService;

  beforeEach(() => {
    service = new LlmService();
  });

  describe('isLoaded', () => {
    it('should return false before loading', () => {
      expect(service.isLoaded()).toBe(false);
    });
  });

  describe('loadModel', () => {
    it('should set loaded to true after delay', async () => {
      await service.loadModel();
      expect(service.isLoaded()).toBe(true);
    });
  });

  describe('unloadModel', () => {
    it('should set loaded to false', async () => {
      await service.loadModel();
      await service.unloadModel();
      expect(service.isLoaded()).toBe(false);
    });
  });

  describe('completion', () => {
    it('should throw when model is not loaded', async () => {
      await expect(
        service.completion({ systemPrompt: 'test', history: [], userTurn: 'hello' })
      ).rejects.toThrow('LLM model not loaded');
    });

    it('should return a greeting response for hello', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'hello',
      });
      expect(result.reply).toBe('Hello! How are you feeling today?');
      expect(result.tokensGenerated).toBeGreaterThan(0);
      expect(typeof result.latencyMs).toBe('number');
    });

    it('should return a positive response for positive sentiment', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'I feel great today',
      });
      expect(result.reply).toBe('That sounds wonderful. Tell me more.');
    });

    it('should return a sad response for negative sentiment', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'I feel sad',
      });
      expect(result.reply).toBe("I'm sorry you're feeling this way. I'm here to listen.");
    });

    it('should return a Socratic response for habit-related questions', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [],
        userTurn: 'I want to build a habit',
      });
      expect(result.reply).toBe('Interesting. Why do you want that?');
    });

    it('should return a Socratic follow-up for habit-related questions with history', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [{ role: 'user', content: 'I want to build a habit' }],
        userTurn: 'I want to build a daily meditation habit',
      });
      expect(result.reply).toBe('What core value does this habit serve for you?');
    });

    it('should return an Arabic Socratic response when user types in Arabic', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [],
        userTurn: 'أريد بناء عادة',
      });
      expect(result.reply).toBe('ممتع. لماذا تريد ذلك؟');
    });

    it('should return an Arabic journaling response when user types in Arabic', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'مرحباً',
      });
      expect(result.reply).toBe('مرحباً! كيف تشعر اليوم؟');
    });

    it('should return an Arabic journaling follow-up for negative sentiment', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'أشعر بالحزن',
      });
      expect(result.reply).toBe('أنا آسف لأنك تشعر بهذه الطريقة. أنا هنا للاستماع.');
    });

    it('should return a default response for unknown input', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'random stuff',
      });
      expect(result.reply).toBe('Thanks for sharing. What else is on your mind?');
    });
  });
});
