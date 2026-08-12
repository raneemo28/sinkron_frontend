export interface SttResult {
  text: string;
  confidence: number;
  latencyMs: number;
}

export class SttService {
  private loaded = false;

  async loadModel() {
    await delay(800);
    this.loaded = true;
  }

  async unloadModel() {
    this.loaded = false;
  }

  isLoaded() {
    return this.loaded;
  }

  async transcribe(_audioBlob: Blob): Promise<SttResult> {
    if (!this.loaded) {
      throw new Error('STT model not loaded');
    }

    const start = Date.now();
    await delay(400);
    const latencyMs = Date.now() - start;

    return {
      text: 'Mock transcription from audio',
      confidence: 0.92,
      latencyMs,
    };
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
