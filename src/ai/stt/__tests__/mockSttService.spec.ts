import { SttService } from '../mockSttService';

describe('SttService', () => {
  let service: SttService;

  beforeEach(() => {
    service = new SttService();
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

  describe('transcribe', () => {
    it('should throw when model is not loaded', async () => {
      await expect(service.transcribe(new Blob(['audio']))).rejects.toThrow('STT model not loaded');
    });

    it('should return transcription result when loaded', async () => {
      await service.loadModel();
      const result = await service.transcribe(new Blob(['audio']));
      expect(result.text).toBe('Mock transcription from audio');
      expect(result.confidence).toBe(0.92);
      expect(typeof result.latencyMs).toBe('number');
    });
  });
});
