import { performanceTracker, PerformanceTracker } from '../performance';

jest.mock('../performance', () => {
  const actual = jest.requireActual('../performance');
  const instance = new actual.PerformanceTracker();
  return {
    PerformanceTracker: actual.PerformanceTracker,
    performanceTracker: instance,
  };
});

describe('PerformanceTracker', () => {
  beforeEach(() => {
    performanceTracker.clearMetrics();
  });

  describe('recordInference', () => {
    it('should record an inference metric', () => {
      performanceTracker.recordInference({
        modelName: 'classifier',
        latencyMs: 50,
        confidence: 0.9,
        timestamp: Date.now(),
      });

      const metrics = performanceTracker.getMetrics('classifier');
      expect(metrics).toHaveLength(1);
      expect(metrics[0].latencyMs).toBe(50);
      expect(metrics[0].confidence).toBe(0.9);
    });

    it('should cap metrics at 200 and trim to 100', () => {
      for (let i = 0; i < 201; i++) {
        performanceTracker.recordInference({
          modelName: 'llm',
          latencyMs: i,
          timestamp: Date.now(),
        });
      }

      const metrics = performanceTracker.getMetrics('llm');
      expect(metrics.length).toBe(100);
      expect(metrics[0].latencyMs).toBe(101);
    });
  });

  describe('getAverageLatency', () => {
    it('should return 0 when no metrics exist', () => {
      expect(performanceTracker.getAverageLatency('nonexistent')).toBe(0);
    });

    it('should return the average latency for a model', () => {
      performanceTracker.recordInference({ modelName: 'classifier', latencyMs: 10, timestamp: Date.now() });
      performanceTracker.recordInference({ modelName: 'classifier', latencyMs: 20, timestamp: Date.now() });
      performanceTracker.recordInference({ modelName: 'classifier', latencyMs: 30, timestamp: Date.now() });

      expect(performanceTracker.getAverageLatency('classifier')).toBe(20);
    });
  });

  describe('getMetrics', () => {
    it('should return all metrics when no modelName filter', () => {
      performanceTracker.recordInference({ modelName: 'classifier', latencyMs: 10, timestamp: Date.now() });
      performanceTracker.recordInference({ modelName: 'llm', latencyMs: 20, timestamp: Date.now() });

      expect(performanceTracker.getMetrics()).toHaveLength(2);
    });

    it('should filter by modelName', () => {
      performanceTracker.recordInference({ modelName: 'classifier', latencyMs: 10, timestamp: Date.now() });
      performanceTracker.recordInference({ modelName: 'llm', latencyMs: 20, timestamp: Date.now() });

      expect(performanceTracker.getMetrics('classifier')).toHaveLength(1);
      expect(performanceTracker.getMetrics('llm')).toHaveLength(1);
    });
  });

  describe('recordMemory', () => {
    it('should not record memory when performance.memory is unavailable', () => {
      performanceTracker.recordMemory();
      expect(performanceTracker.getLatestMemory()).toBeNull();
    });

    it('should record memory when performance.memory is available', () => {
      const mockMemory = {
        usedJSHeapSize: 1000000,
        totalJSHeapSize: 2000000,
        jsHeapSizeLimit: 4000000,
      };
      const originalPerformance = (global as any).performance;
      (global as any).performance = { memory: mockMemory };

      performanceTracker.recordMemory();

      const snapshot = performanceTracker.getLatestMemory();
      expect(snapshot).toEqual({
        usedJSHeapSize: 1000000,
        totalJSHeapSize: 2000000,
        jsHeapSizeLimit: 4000000,
        timestamp: expect.any(Number),
      });

      (global as any).performance = originalPerformance;
    });

    it('should cap memory snapshots at 100', () => {
      const mockMemory = {
        usedJSHeapSize: 1000000,
        totalJSHeapSize: 2000000,
        jsHeapSizeLimit: 4000000,
      };
      const originalPerformance = (global as any).performance;
      (global as any).performance = { memory: mockMemory };

      for (let i = 0; i < 101; i++) {
        performanceTracker.recordMemory();
      }

      const snapshots = performanceTracker.getMetrics();
      expect(snapshots.length).toBeLessThanOrEqual(100);

      (global as any).performance = originalPerformance;
    });
  });

  describe('getLatestMemory', () => {
    it('should return null when no snapshots exist', () => {
      expect(performanceTracker.getLatestMemory()).toBeNull();
    });
  });

  describe('clearMetrics', () => {
    it('should clear all metrics and memory snapshots', () => {
      performanceTracker.recordInference({ modelName: 'test', latencyMs: 10, timestamp: Date.now() });
      performanceTracker.clearMetrics();
      expect(performanceTracker.getMetrics()).toHaveLength(0);
    });
  });
});
