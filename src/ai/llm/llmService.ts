export interface LlmRequest {
  systemPrompt: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  userTurn: string;
}

export interface LlmResponse {
  reply: string;
  tokensGenerated: number;
  latencyMs: number;
}

export interface ILlmService {
  loadModel(): Promise<void>;
  unloadModel(): Promise<void>;
  isLoaded(): boolean;
  completion(request: LlmRequest): Promise<LlmResponse>;
}

export class LlmService implements ILlmService {
  private loaded = false;
  private llamaContext: { completion: (params: { messages: { role: string; content: string }[] }) => Promise<{ text: string; tokens_predicted?: number }>; release: () => Promise<void> } | null = null;
  private loadPromise: Promise<void> | null = null;

  async loadModel() {
    if (this.loaded) return;
    if (this.loadPromise) {
      console.log('[LLM] Load already in progress, returning existing promise');
      return this.loadPromise;
    }

    this.loadPromise = (async () => {
      try {
        console.log('[LLM] Starting model load...');
        const { ensureModelOnDisk } = await import('../lifecycle/modelAssets');
        const modelPath = await ensureModelOnDisk();
        console.log('[LLM] Model on disk:', modelPath);

      const mod = await import('llama.rn');
      const raw = mod.default || mod.initLlama || mod;
      const initLlama = raw as unknown as (params: { model: string; n_ctx: number; n_batch: number; n_threads: number; n_gpu_layers: number; use_mlock: boolean }) => Promise<{ completion: (params: { messages: { role: string; content: string }[] }) => Promise<{ text: string; tokens_predicted?: number }>; release: () => Promise<void> }>;
      
      if (typeof initLlama !== 'function') {
        throw new Error('llama.rn init function not found');
      }

      const loadTimeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('[LLM] Model loading timed out after 60s — likely native deadlock')), 60000)
      );

      this.llamaContext = await Promise.race([
        initLlama({
          model: modelPath,
          n_ctx: 2048,
          n_batch: 128,
          n_threads: 2,
          n_gpu_layers: 0,
          use_mlock: false,
        }),
        loadTimeout,
      ]);

        this.loaded = true;
        console.log('[LLM] Model loaded successfully');
      } catch (e) {
        console.error('Failed to load real LLM model, falling back to mock:', e);
        this.llamaContext = null;
        this.loaded = false;
        this.loadPromise = null;
        throw e;
      }
    })();

    try {
      return await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  async unloadModel() {
    if (!this.loaded) return;
    try {
      if (this.llamaContext) {
        await this.llamaContext.release();
      }
    } catch {
      // ignore release errors
    } finally {
      this.llamaContext = null;
      this.loaded = false;
      this.loadPromise = null;
    }
  }

  isLoaded() {
    return this.loaded;
  }

  async completion(request: LlmRequest): Promise<LlmResponse> {
    if (!this.loaded || !this.llamaContext) {
      throw new Error('LLM model not loaded');
    }

    const start = Date.now();
    const messages = [
      { role: 'system', content: request.systemPrompt },
      ...request.history,
      { role: 'user', content: request.userTurn },
    ];

    try {
      const result = await this.llamaContext.completion({ messages });
      const reply = result.text || '';
      const tokensGenerated = result.tokens_predicted ?? reply.split(/\s+/).length;
      const latencyMs = Date.now() - start;

      return {
        reply,
        tokensGenerated,
        latencyMs,
      };
    } catch (e) {
      console.error('LLM completion failed:', e);
      throw e;
    }
  }
}