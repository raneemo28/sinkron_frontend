import { ClassifierService } from './mockClassifier';

describe('ClassifierService', () => {
  let classifier: ClassifierService;

  beforeEach(async () => {
    classifier = new ClassifierService();
    await classifier.loadModel();
  });

  describe('label classification', () => {
             
    it('should return Suicidal for strongly negative sentiment', async () => {
      const result = await classifier.classify('I feel sad bad awful and tired every day');
      expect(result.label).toBe('Suicidal');
    });

    it('should return Positive for strongly positive sentiment', async () => {
      const result = await classifier.classify('I am feeling happy great and amazing good');
      expect(result.label).toBe('Positive');
    });

    it('should return Neutral for mixed sentiment', async () => {
      const result = await classifier.classify('I am feeling okay today');
      expect(result.label).toBe('Neutral');
    });
  });

  describe('disappointed label', () => {
    it('should return disappointed for very short generic acknowledgment', async () => {
      const result = await classifier.classify('ok');
      expect(result.label).toBe('disappointed');
    });

    it('should return disappointed for thanks', async () => {
      const result = await classifier.classify('thanks');
      expect(result.label).toBe('disappointed');
    });

    it('should return disappointed for sure', async () => {
      const result = await classifier.classify('sure');
      expect(result.label).toBe('disappointed');
    });

    it('should not return disappointed for meaningful responses', async () => {
      const result = await classifier.classify('I appreciate your help with this');
      expect(result.label).not.toBe('disappointed');
    });

    it('should not return disappointed for longer generic responses', async () => {
      const result = await classifier.classify('Thanks for sharing that with me');
      expect(result.label).not.toBe('disappointed');
    });
  });

  describe('score range', () => {
    it('should return score between -1 and 1', async () => {
      const result = await classifier.classify('some text');
      expect(result.score).toBeGreaterThanOrEqual(-1);
      expect(result.score).toBeLessThanOrEqual(1);
    });
  });

  describe('latency', () => {
    it('should return a positive latencyMs value', async () => {
      const result = await classifier.classify('test');
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    });
  });

  describe('unloaded state', () => {
    it('should throw when model is not loaded', async () => {
      const unloaded = new ClassifierService();
      await expect(unloaded.classify('test')).rejects.toThrow('Classifier model not loaded');
    });
  });

  describe('isLoaded', () => {
    it('should return false before loading', () => {
      const classifier = new ClassifierService();
      expect(classifier.isLoaded()).toBe(false);
    });

    it('should return true after loading', async () => {
      const classifier = new ClassifierService();
      await classifier.loadModel();
      expect(classifier.isLoaded()).toBe(true);
    });

    it('should return false after unloading', async () => {
      const classifier = new ClassifierService();
      await classifier.loadModel();
      await classifier.unloadModel();
      expect(classifier.isLoaded()).toBe(false);
    });
  });
});
