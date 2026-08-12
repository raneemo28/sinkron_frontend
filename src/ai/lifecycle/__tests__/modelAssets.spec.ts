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
});
