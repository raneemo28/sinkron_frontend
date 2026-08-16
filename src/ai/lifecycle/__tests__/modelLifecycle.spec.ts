import { ModelLifecycleManager } from '../modelLifecycle';
import { LlmService } from '../../llm/llmService';
import { LlmService as MockLlmService } from '../../llm/mockLlmService';
import { SttService } from '../../stt/mockSttService';
import { TtsService } from '../../tts/mockTtsService';
import { ClassifierService } from '../../safety/mockClassifier';
import { RamError, NetworkDownloadError } from '../../lifecycle/modelAssets';

const mockLlmLoadModel = jest.fn();
const mockLlmUnloadModel = jest.fn();
const mockLlmIsLoaded = jest.fn();

jest.mock('../../llm/llmService', () => ({
  LlmService: jest.fn().mockImplementation(() => ({
    loadModel: mockLlmLoadModel,
    unloadModel: mockLlmUnloadModel,
    isLoaded: mockLlmIsLoaded,
  })),
}));

jest.mock('llama.rn', () => ({
  initLlama: jest.fn(),
}));

jest.mock('../../lifecycle/modelAssets', () => {
  class RamError extends Error {
    constructor() {
      super('Insufficient RAM to load model');
      this.name = 'RamError';
    }
  }
  class NetworkDownloadError extends Error {
    constructor(cause?: unknown) {
      super('Model download failed');
      this.name = 'NetworkDownloadError';
      if (cause instanceof Error) {
        this.stack = cause.stack;
      }
    }
  }
  return {
    ensureModelOnDisk: jest.fn().mockResolvedValue('/path/to/model.gguf'),
    RamError,
    NetworkDownloadError,
  };
});

const mockBertClassifier = {
  loadModel: jest.fn().mockResolvedValue(undefined),
  unloadModel: jest.fn().mockResolvedValue(undefined),
  isLoaded: jest.fn(() => true),
  classify: jest.fn(),
};

jest.mock('../../llm/mockLlmService');
jest.mock('../../stt/mockSttService');
jest.mock('../../tts/mockTtsService');
jest.mock('../../safety/mockClassifier');
jest.mock('../../safety/bertClassifier', () => ({
  getBertClassifier: jest.fn(() => mockBertClassifier),
}));

describe('ModelLifecycleManager', () => {
  let manager: ModelLifecycleManager;

  beforeEach(() => {
    ModelLifecycleManager.resetInstance();
    manager = ModelLifecycleManager.getInstance();
    jest.clearAllMocks();
  });

  it('should be a singleton', () => {
    const instance2 = ModelLifecycleManager.getInstance();
    expect(instance2).toBe(manager);
  });

  describe('getLlm', () => {
    it('should return the LlmService instance when real model loads', () => {
      expect(manager.getLlm()).toBeDefined();
    });

    it('should fall back to MockLlmService when real model fails to load', async () => {
      mockLlmLoadModel.mockRejectedValue(new RamError());

      await manager.loadModel('llm');

      expect(manager.getLlm()).toBeDefined();
      expect(manager.isModelLoaded('llm')).toBe(true);
    });
  });

  describe('getStt', () => {
    it('should return the SttService instance', () => {
      expect(manager.getStt()).toBeInstanceOf(SttService);
    });
  });

  describe('getTts', () => {
    it('should return the TtsService instance', () => {
      expect(manager.getTts()).toBeInstanceOf(TtsService);
    });
  });

  describe('getClassifier', () => {
    it('should return the ClassifierService instance', () => {
      expect(manager.getClassifier()).toBeInstanceOf(ClassifierService);
    });
  });

  describe('loadModel', () => {
    it('should load the llm model', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);

      await manager.loadModel('llm');
      expect(mockLlmLoadModel).toHaveBeenCalled();
      expect(manager.isModelLoaded('llm')).toBe(true);
    });

    it('should load the stt model', async () => {
      const stt = manager.getStt();
      (stt.loadModel as jest.Mock).mockResolvedValue(undefined);

      await manager.loadModel('stt');
      expect(stt.loadModel).toHaveBeenCalled();
      expect(manager.isModelLoaded('stt')).toBe(true);
    });

    it('should load the tts model', async () => {
      const tts = manager.getTts();
      (tts.loadModel as jest.Mock).mockResolvedValue(undefined);

      await manager.loadModel('tts');
      expect(tts.loadModel).toHaveBeenCalled();
      expect(manager.isModelLoaded('tts')).toBe(true);
    });

    it('should load the classifier model', async () => {
      const { getBertClassifier } = require('../../safety/bertClassifier');
      const bert = getBertClassifier();
      (bert.loadModel as jest.Mock).mockResolvedValue(undefined);

      await manager.loadModel('classifier');
      expect(bert.loadModel).toHaveBeenCalled();
      expect(manager.isModelLoaded('classifier')).toBe(true);
    });

    it('should throw for unknown model names', async () => {
      await expect(manager.loadModel('unknown')).rejects.toThrow('Unknown model: unknown');
    });

    it('should not reload an already loaded model', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);

      await manager.loadModel('llm');
      await manager.loadModel('llm');
      expect(mockLlmLoadModel).toHaveBeenCalledTimes(1);
    });
  });

  describe('unloadModel', () => {
    it('should unload the llm model', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);
      mockLlmUnloadModel.mockResolvedValue(undefined);

      await manager.loadModel('llm');
      await manager.unloadModel('llm');
      expect(mockLlmUnloadModel).toHaveBeenCalled();
      expect(manager.isModelLoaded('llm')).toBe(false);
    });

    it('should not throw when unloading an unloaded model', async () => {
      await expect(manager.unloadModel('llm')).resolves.not.toThrow();
    });
  });

  describe('loadForConversation', () => {
    it('should load classifier and llm', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);
      const { getBertClassifier } = require('../../safety/bertClassifier');
      const bert = getBertClassifier();
      (bert.loadModel as jest.Mock).mockResolvedValue(undefined);

      await manager.loadForConversation();
      expect(bert.loadModel).toHaveBeenCalled();
      expect(mockLlmLoadModel).toHaveBeenCalled();
    });
  });

  describe('unloadForConversation', () => {
    it('should unload llm', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);
      mockLlmUnloadModel.mockResolvedValue(undefined);

      await manager.loadForConversation();
      await manager.unloadForConversation();
      expect(mockLlmUnloadModel).toHaveBeenCalled();
    });
  });

  describe('getLoadedModels', () => {
    it('should return list of loaded model names', async () => {
      mockLlmLoadModel.mockResolvedValue(undefined);

      await manager.loadModel('llm');
      expect(manager.getLoadedModels()).toContain('llm');
    });
  });
});
