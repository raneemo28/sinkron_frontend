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

    it('should return an Arabic Socratic response with history', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'socratic questioning prompt',
        history: [{ role: 'user', content: 'أريد بناء عادة' }],
        userTurn: 'أريد بناء عادة رياضية',
      });
      expect(result.reply).toBe('أنا أعمل حالياً في الوضع البديل ولا أستطيع إنشاء العادات أو جدولتها. لإنشاء عادة، يرجى إعادة المحاولة عندما يكون الاتصال بالإنترنت متاحاً لتنزيل النموذج الكامل.');
    });

    it('should return an Arabic greeting response', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'مرحباً',
      });
      expect(result.reply).toBe('مرحباً! كيف تشعر اليوم؟ أنا هنا للاستماع إليك.');
    });

    it('should return an Arabic positive response', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'أنا رائع',
      });
      expect(result.reply).toBe('يسعدني سماع ذلك! أخبرني المزيد عن يومك.');
    });

    it('should return an Arabic negative response', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'أشعر بالحزن',
      });
      expect(result.reply).toBe('أنا آسف لأنك تمر بوقت صعب. أنا هنا للاستماع — أخبرني بالمزيد إن شئت.');
    });

    it('should return an Arabic anxious response', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'أنا قلقان',
      });
      expect(result.reply).toBe('أفهم أن الأمور قد تبدو صعبة أحياناً. ما الذي يقلقك تحديداً؟');
    });

    it('should return an Arabic default response', async () => {
      const arService = new LlmService('ar');
      await arService.loadModel();
      const result = await arService.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'شيء عشوائي',
      });
      expect(result.reply).toBe('شكراً لمشاركتك هذا معي. ما الذي يدور في ذهنك أكثر؟');
    });

    it('should return a worried response in English', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'I am worried about that',
      });
      expect(result.reply).toBe("I understand things can feel overwhelming sometimes. What's been on your mind?");
    });

    it('should return a nervous response in English', async () => {
      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a reflective journaling companion',
        history: [],
        userTurn: 'I feel anxious about the exam',
      });
      expect(result.reply).toBe("I understand things can feel overwhelming sometimes. What's been on your mind?");
    });
  });
});
