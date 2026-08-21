import { LlmService } from '../llmService';

jest.mock('llama.rn', () => jest.fn());

jest.mock('../../lifecycle/modelAssets', () => ({
  ensureModelOnDisk: jest.fn().mockResolvedValue('/path/to/model.gguf'),
}));

describe('LlmService', () => {
  let service: LlmService;

  beforeEach(() => {
    jest.clearAllMocks();
    const initLlama = require('llama.rn');
    initLlama.mockResolvedValue({ completion: jest.fn(), release: jest.fn() });
    service = new LlmService();
  });

  describe('isLoaded', () => {
    it('should return false when context is null', () => {
      expect(service.isLoaded()).toBe(false);
    });
  });

  describe('loadModel', () => {
    it('should load the model and set context', async () => {
      const mockContext = { completion: jest.fn(), release: jest.fn() };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();

      expect(service.isLoaded()).toBe(true);
      expect(initLlama).toHaveBeenCalledWith({
        model: '/path/to/model.gguf',
        n_ctx: 2048,
        n_batch: 512,
        n_threads: 4,
        n_gpu_layers: 0,
        use_mlock: true,
      });
    });

    it('should not reload if already loaded', async () => {
      const mockContext = { completion: jest.fn(), release: jest.fn() };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      await service.loadModel();

      expect(initLlama).toHaveBeenCalledTimes(1);
    });

    it('should return the same promise if loading is in flight', async () => {
      const mockContext = { completion: jest.fn(), release: jest.fn() };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      const p1 = service.loadModel();
      const p2 = service.loadModel();

      await Promise.all([p1, p2]);
      expect(initLlama).toHaveBeenCalledTimes(1);
    });
  });

  describe('unloadModel', () => {
    it('should release context and set to null', async () => {
      const mockContext = { completion: jest.fn(), release: jest.fn() };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      await service.unloadModel();

      expect(service.isLoaded()).toBe(false);
      expect(mockContext.release).toHaveBeenCalled();
    });

    it('should not throw when unloading without loading', async () => {
      await expect(service.unloadModel()).resolves.not.toThrow();
    });
  });

  describe('completion', () => {
    it('should throw when model is not loaded', async () => {
      await expect(
        service.completion({ systemPrompt: 'test', history: [], userTurn: 'hello' })
      ).rejects.toThrow('LLM model not loaded');
    });

    it('should return a response with reply, tokensGenerated, and latencyMs', async () => {
      const mockContext = { completion: jest.fn().mockResolvedValue({ text: 'Hello!', tokens_predicted: 5 }) };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'hello',
      });

      expect(result.reply).toBe('Hello!');
      expect(result.tokensGenerated).toBe(5);
      expect(typeof result.latencyMs).toBe('number');
    });

    it('should estimate tokens from word count when tokens_predicted is not available', async () => {
      const mockContext = { completion: jest.fn().mockResolvedValue({ text: 'Hello world test' }) };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      const result = await service.completion({
        systemPrompt: 'You are a helper',
        history: [],
        userTurn: 'hello',
      });

      expect(result.tokensGenerated).toBe(3);
    });

    it('should include system, history, and user messages in the completion call', async () => {
      const mockContext = { completion: jest.fn().mockResolvedValue({ text: 'Hi' }) };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      await service.completion({
        systemPrompt: 'System prompt',
        history: [{ role: 'user', content: 'Previous' }],
        userTurn: 'Current',
      });

      const completionCall = mockContext.completion.mock.calls[0][0];
      expect(completionCall.messages[0].role).toBe('system');
      expect(completionCall.messages[0].content).toBe('System prompt');
      expect(completionCall.messages[1].role).toBe('user');
      expect(completionCall.messages[1].content).toBe('Previous');
      expect(completionCall.messages[2].role).toBe('user');
      expect(completionCall.messages[2].content).toBe('Current');
    });

    it('should throw when initLlama is not a function', async () => {
      jest.resetModules();
      jest.dontMock('llama.rn');
      jest.doMock('llama.rn', () => ({ default: null, initLlama: null }));
      jest.doMock('../../lifecycle/modelAssets', () => ({
        ensureModelOnDisk: jest.fn().mockResolvedValue('/path/to/model.gguf'),
      }));

      const { LlmService } = require('../llmService');
      const service = new LlmService();
      await expect(service.loadModel()).rejects.toThrow('llama.rn init function not found');

      jest.resetModules();
      jest.dontMock('llama.rn');
      jest.doMock('llama.rn', () => jest.fn());
    });

    it('should reset state on load failure and rethrow', async () => {
      const initLlama = require('llama.rn');
      initLlama.mockRejectedValueOnce(new Error('load failed'));

      await expect(service.loadModel()).rejects.toThrow('load failed');
      expect(service.isLoaded()).toBe(false);
    });

    it('should throw on completion failure and log error', async () => {
      const mockContext = { completion: jest.fn().mockRejectedValue(new Error('completion failed')), release: jest.fn() };
      const initLlama = require('llama.rn');
      initLlama.mockResolvedValue(mockContext);

      await service.loadModel();
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await expect(service.completion({ systemPrompt: 'test', history: [], userTurn: 'hello' })).rejects.toThrow('completion failed');
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });
});
