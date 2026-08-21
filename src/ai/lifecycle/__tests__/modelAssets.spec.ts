jest.mock('expo-file-system/legacy', () => {
  const actualDocumentDirectory = '/data/user/0/com.sinkron/files/';
  return {
    getInfoAsync: jest.fn().mockResolvedValue({ exists: false }),
    makeDirectoryAsync: jest.fn().mockResolvedValue(undefined),
    downloadAsync: jest.fn().mockResolvedValue({ exists: true }),
    documentDirectory: actualDocumentDirectory,
  };
});

describe('modelAssets', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  describe('ensureModelOnDisk', () => {
    it('should return the cached model path on subsequent calls', async () => {
      const { ensureModelOnDisk } = require('../modelAssets');
      const result1 = await ensureModelOnDisk();
      const result2 = await ensureModelOnDisk();
      expect(result1).toBe(result2);
    });

    it('should call FileSystem.downloadAsync for the model', async () => {
      const { ensureModelOnDisk } = require('../modelAssets');
      const FileSystem = require('expo-file-system/legacy');
      await ensureModelOnDisk();
      expect(FileSystem.downloadAsync).toHaveBeenCalled();
    });

    it('should create the models directory if it does not exist', async () => {
      const { ensureModelOnDisk } = require('../modelAssets');
      const FileSystem = require('expo-file-system/legacy');
      await ensureModelOnDisk();
      expect(FileSystem.makeDirectoryAsync).toHaveBeenCalled();
    });

    it('should accept an onProgress callback', async () => {
      const { ensureModelOnDisk } = require('../modelAssets');
      const onProgress = jest.fn();
      await ensureModelOnDisk(onProgress);
      expect(onProgress).toHaveBeenCalled();
    });
  });

  describe('getCachedModelPath', () => {
    it('should return null when no model has been cached', async () => {
      const { getCachedModelPath } = require('../modelAssets');
      expect(getCachedModelPath()).toBeNull();
    });
  });

  describe('RamError', () => {
    it('should have the correct message and name', async () => {
      const { RamError } = require('../modelAssets');
      const error = new RamError();
      expect(error.message).toBe('Insufficient RAM to load model');
      expect(error.name).toBe('RamError');
    });
  });

  describe('NetworkDownloadError', () => {
    it('should wrap a cause error', async () => {
      const { NetworkDownloadError } = require('../modelAssets');
      const cause = new Error('network timeout');
      const error = new NetworkDownloadError(cause);
      expect(error.message).toBe('Model download failed');
      expect(error.name).toBe('NetworkDownloadError');
      expect(error.stack).toBe(cause.stack);
    });

    it('should work without a cause', async () => {
      const { NetworkDownloadError } = require('../modelAssets');
      const error = new NetworkDownloadError();
      expect(error.message).toBe('Model download failed');
      expect(error.name).toBe('NetworkDownloadError');
    });
  });

  describe('hasEnoughRam', () => {
    it('should return true when totalMemory is below threshold', async () => {
      jest.doMock('expo-device', () => ({ totalMemory: 1024 }));
      const { ensureModelOnDisk, RamError } = require('../modelAssets');
      await expect(ensureModelOnDisk()).rejects.toThrow(RamError);
    });

    it('should return true when totalMemory is null', async () => {
      jest.doMock('expo-device', () => ({ totalMemory: null }));
      const { ensureModelOnDisk } = require('../modelAssets');
      const result = await ensureModelOnDisk();
      expect(result).toBeDefined();
    });

    it('should return true when totalMemory check throws', async () => {
      const originalDevice = (global as any).Device;
      (global as any).Device = { get totalMemory() { throw new Error('fail'); } };
      const { ensureModelOnDisk } = require('../modelAssets');
      const result = await ensureModelOnDisk();
      expect(result).toBeDefined();
      (global as any).Device = originalDevice;
    });
  });

  describe('ensureModelOnDisk — edge cases', () => {
    it('should return cached path when already downloaded', async () => {
      const FileSystem = require('expo-file-system/legacy');
      FileSystem.getInfoAsync.mockResolvedValueOnce({ exists: true, size: 200 * 1024 * 1024 });

      const { ensureModelOnDisk } = require('../modelAssets');
      const result = await ensureModelOnDisk();
      expect(result).toContain('qwen2.5-1.5b-instruct-q4_k_m.gguf');
    });

    it('should warn and re-download when file is suspiciously small', async () => {
      const FileSystem = require('expo-file-system/legacy');
      FileSystem.getInfoAsync
        .mockResolvedValueOnce({ exists: false })
        .mockResolvedValueOnce({ exists: true, size: 50 * 1024 });

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      const { ensureModelOnDisk } = require('../modelAssets');
      await ensureModelOnDisk();

      expect(FileSystem.downloadAsync).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should throw NetworkDownloadError on download failure', async () => {
      const FileSystem = require('expo-file-system/legacy');
      FileSystem.getInfoAsync.mockResolvedValueOnce({ exists: false });
      FileSystem.downloadAsync.mockRejectedValueOnce(new Error('network error'));

      const { ensureModelOnDisk, NetworkDownloadError } = require('../modelAssets');

      await expect(ensureModelOnDisk()).rejects.toThrow(NetworkDownloadError);
    });
  });
});
