export interface TtsResult {
  audioBlob: Blob;
  latencyMs: number;
}

export class TtsService {
  private loaded = false;

  async loadModel() {
    await delay(600);
    this.loaded = true;
  }

  async unloadModel() {
    this.loaded = false;
  }

  isLoaded() {
    return this.loaded;
  }

  async synthesize(text: string): Promise<TtsResult> {
    if (!this.loaded) {
      throw new Error('TTS model not loaded');
    }

    const start = Date.now();
    await delay(300);
    const latencyMs = Date.now() - start;

    return {
      audioBlob: new Blob(['mock audio'], { type: 'audio/wav' }),
      latencyMs,
    };
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
