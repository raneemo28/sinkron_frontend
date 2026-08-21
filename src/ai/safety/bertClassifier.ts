import { ClassificationResult } from './mockClassifier';
import { ensureBertModelOnDisk, ensureArabertModelOnDisk } from './bertModelAssets';
import { BertTokenizer, TokenizerConfig } from './tokenizer';

let ort: any = null;

async function getOrt() {
  if (!ort) {
    for (let attempt = 0; attempt < 1; attempt++) {
      try {
        const mod = await import('onnxruntime-react-native');
        const candidate = mod.default || mod;
        
        if (candidate && candidate.InferenceSession) {
          ort = candidate;
          break;
        }
      } catch (e) {
        console.error(`ONNX runtime load attempt ${attempt + 1} failed:`, e);
      }
      
      if (attempt < 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }
  return ort || null;
}

export interface BertClassifierService {
  unloadModel(): Promise<void>;
  isLoaded(): boolean;
  classify(text: string): Promise<ClassificationResult>;
}

export const BERT_6_CLASS_LABELS = ['suicidal', 'depressed', 'anxious', 'disappointed', 'neutral', 'happy'] as const;
type SixClassLabel = typeof BERT_6_CLASS_LABELS[number];

export class BertClassifierServiceImpl implements BertClassifierService {
  private session: any = null;
  private loaded = false;
  private modelType: 'bert' | 'arabert' | null = null;
  private loadPromise: Promise<void> | null = null;
  private tokenizer: BertTokenizer = new BertTokenizer();

  async loadModel(language: 'en' | 'ar' = 'en'): Promise<void> {
    if (this.loaded && this.modelType === (language === 'ar' ? 'arabert' : 'bert')) return;
    if (this.loadPromise) {
      console.log('[BERT] Load already in progress, returning existing promise');
      return this.loadPromise;
    }

    this.loadPromise = (async () => {
      try {
        const modelUri = language === 'ar'
          ? await ensureArabertModelOnDisk()
          : await ensureBertModelOnDisk();

        const ort = await getOrt();
        if (!ort || !ort.InferenceSession) {
          console.warn('ONNX runtime not available — BERT classifier disabled, falling back to rule-based classifier.');
          return;
        }

        this.session = await ort.InferenceSession.create(modelUri, {
          executionProviders: ['cpu'],
        });

        this.modelType = language === 'ar' ? 'arabert' : 'bert';

        if (language === 'ar') {
          await this.tokenizer.load(
            require('../models/Arabert/vocab.txt'),
            {
              doLowerCase: false,
              modelMaxLength: 128,
              unkToken: '[UNK]',
              sepToken: '[SEP]',
              padToken: '[PAD]',
              clsToken: '[CLS]',
              maskToken: '[MASK]',
            }
          );
        } else {
          await this.tokenizer.load(
            require('../models/bert/vocab.txt'),
            {
              doLowerCase: true,
              modelMaxLength: 256,
              unkToken: '[UNK]',
              sepToken: '[SEP]',
              padToken: '[PAD]',
              clsToken: '[CLS]',
              maskToken: '[MASK]',
            }
          );
        }

        this.loaded = true;
        console.log('[BERT] Model and tokenizer loaded successfully, type:', this.modelType);
      } catch (e) {
        console.error('[BERT] Load failed. message=', e instanceof Error ? e.message : String(e));
        console.error('[BERT] Load failed. stack=', e instanceof Error ? e.stack : 'n/a');
        try {
          console.error('[BERT] Load failed. raw=', JSON.stringify(e, Object.getOwnPropertyNames(e)));
        } catch {}
        this.session = null;
        this.loaded = false;
        this.modelType = null;
        throw e;
      }
    })();

    try {
      return await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  async unloadModel(): Promise<void> {
    if (this.session) {
      try {
        await this.session.release();
      } catch {
        // ignore release errors
      }
      this.session = null;
    }
    this.loaded = false;
    this.modelType = null;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  async classify(text: string): Promise<ClassificationResult> {
    if (!this.loaded || !this.session) {
      throw new Error('BERT model not loaded');
    }

    const start = Date.now();
    const ort = await getOrt();

    try {
      const { inputIds, attentionMask } = this.tokenizer.tokenize(text);
      const tokenTypeIds = new Array(inputIds.length).fill(0);

      const feeds: Record<string, any> = {
        input_ids: new ort.Tensor('int64', inputIds, [1, inputIds.length]),
        attention_mask: new ort.Tensor('int64', attentionMask, [1, attentionMask.length]),
        token_type_ids: new ort.Tensor('int64', tokenTypeIds, [1, tokenTypeIds.length]),
      };

      const results = await this.session.run(feeds);
      const logits = results.logits?.data as Float32Array;

      if (!logits || logits.length < 2) {
        throw new Error('Invalid model output');
      }

      const label = this.mapLogitsToLabel(logits);
      const score = this.labelToScore(label);
      const latencyMs = Date.now() - start;

      return { label, score, latencyMs };
    } catch (e) {
      console.error('BERT classification failed:', e);
      throw e;
    }
  }

  private mapLogitsToLabel(logits: Float32Array): SixClassLabel {
    if (logits.length >= 6) {
      const scores = Array.from(logits).slice(0, 6);
      const maxIndex = scores.indexOf(Math.max(...scores));
      return BERT_6_CLASS_LABELS[Math.min(maxIndex, 5)];
    }

    const positiveScore = logits[1];
    const negativeScore = logits[0];
    const sentiment = (positiveScore - negativeScore) * 2;

    if (sentiment < -0.5) return 'suicidal';
    if (sentiment > 0.3) return 'happy';
    return 'neutral';
  }

  private labelToScore(label: SixClassLabel): number {
    switch (label) {
      case 'happy':
        return 0.8;
      case 'neutral':
        return 0.1;
      case 'anxious':
        return -0.4;
      case 'depressed':
        return -0.7;
      case 'disappointed':
        return -0.5;
      case 'suicidal':
        return -0.9;
    }
  }
}

let cachedBertInstance: BertClassifierServiceImpl | null = null;

export async function getBertClassifier(): Promise<BertClassifierService> {
  if (!cachedBertInstance) {
    cachedBertInstance = new BertClassifierServiceImpl();
  }
  return cachedBertInstance;
}