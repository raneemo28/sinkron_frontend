import { TtsService } from '../mockTtsService';

describe('TtsService', () => {
  let service: TtsService;

  beforeEach(() => {
    service = new TtsService();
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

  describe('synthesize', () => {
    it('should throw when model is not loaded', async () => {
      await expect(service.synthesize('hello')).rejects.toThrow('TTS model not loaded');
    });

    it('should return audio blob when loaded', async () => {
      await service.loadModel();
      const result = await service.synthesize('Hello world');
      expect(result.audioBlob).toBeInstanceOf(Blob);
      expect(result.audioBlob.size).toBeGreaterThan(0);
      expect(typeof result.latencyMs).toBe('number');
    });
  });
});
