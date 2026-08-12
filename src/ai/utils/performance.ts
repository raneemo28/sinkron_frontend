export interface InferenceMetrics {
  modelName: string;
  latencyMs: number;
  tokensGenerated?: number;
  confidence?: number;
  timestamp: number;
}

export interface MemorySnapshot {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  timestamp: number;
}

export class PerformanceTracker {
  private metrics: InferenceMetrics[] = [];
  private memorySnapshots: MemorySnapshot[] = [];
  private maxSnapshots = 100;

  recordInference(metric: InferenceMetrics) {
    this.metrics.push(metric);
    if (this.metrics.length > 200) {
      this.metrics = this.metrics.slice(-100);
    }
  }

  recordMemory() {
    if (typeof globalThis !== 'undefined' && (globalThis as any).performance?.memory) {
      const mem = (globalThis as any).performance.memory as {
        usedJSHeapSize: number;
        totalJSHeapSize: number;
        jsHeapSizeLimit: number;
      };
      const snapshot: MemorySnapshot = {
        usedJSHeapSize: mem.usedJSHeapSize,
        totalJSHeapSize: mem.totalJSHeapSize,
        jsHeapSizeLimit: mem.jsHeapSizeLimit,
        timestamp: Date.now(),
      };
      this.memorySnapshots.push(snapshot);
      if (this.memorySnapshots.length > this.maxSnapshots) {
        this.memorySnapshots = this.memorySnapshots.slice(-this.maxSnapshots);
      }
    }
  }

  getAverageLatency(modelName: string): number {
    const relevant = this.metrics.filter((m) => m.modelName === modelName);
    if (!relevant.length) return 0;
    return relevant.reduce((sum, m) => sum + m.latencyMs, 0) / relevant.length;
  }

  getLatestMemory(): MemorySnapshot | null {
    return this.memorySnapshots[this.memorySnapshots.length - 1] ?? null;
  }

  getMetrics(modelName?: string): InferenceMetrics[] {
    if (!modelName) return this.metrics;
    return this.metrics.filter((m) => m.modelName === modelName);
  }

  clearMetrics() {
    this.metrics = [];
    this.memorySnapshots = [];
  }
}

export const performanceTracker = new PerformanceTracker();
