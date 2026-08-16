import { LlmService } from '../mockLlmService';

describe('MockLlmService', () => {
  let service: LlmService;

  beforeEach(() => {
    service = new LlmService('en');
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
      expect(result.reply).toBe("Hello! How are you feeling today? I'm here to listen.");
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
      expect(result.reply).toBe("That sounds wonderful! Tell me more about your day.");
    });

    it('should return a sad response for negative sentiment', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'I feel sad',
      });
      expect(result.reply).toBe("I'm sorry you're going through a tough time. I'm here to listen — tell me more if you'd like.");
    });

    it('should return a Socratic response for habit-related questions', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [],
        userTurn: 'I want to build a habit',
      });
      expect(result.reply).toBe("I'd love to help you build a new habit! Unfortunately, the full AI model isn't available right now, so I'm unable to create habits automatically. Please try again later when the model can be downloaded.");
    });

    it('should return a Socratic follow-up for habit-related questions with history', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [{ role: 'user', content: 'I want to build a habit' }],
        userTurn: 'I want to build a daily meditation habit',
      });
      expect(result.reply).toBe("I'm currently running in fallback mode and cannot create or schedule habits. To use the full habit-creation flow, please retry when the AI model is available.");
    });

    it('should return an Arabic Socratic response when user types in Arabic', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [],
        userTurn: 'أريد بناء عادة',
      });
      expect(result.reply).toBe("يسعدني مساعدتك! للأسف، النموذج الذكي الكامل غير متوفر حالياً ولا يمكنني إنشاء العادات تلقائياً. يُرجى المحاولة مرة أخرى لاحقاً عندما يكون النموذج متاحاً.");
    });

    it('should return an Arabic journaling response when user types in Arabic', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'مرحباً',
      });
      expect(result.reply).toBe('مرحباً! كيف تشعر اليوم؟ أنا هنا للاستماع إليك.');
    });

    it('should return an Arabic journaling follow-up for negative sentiment', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'أشعر بالحزن',
      });
      expect(result.reply).toBe('أنا آسف لأنك تمر بوقت صعب. أنا هنا للاستماع — أخبرني بالمزيد إن شئت.');
    });

    it('should return a default response for unknown input', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'random stuff',
      });
      expect(result.reply).toBe("Thank you for sharing that with me. What else is on your mind?");
    });
  });
});
