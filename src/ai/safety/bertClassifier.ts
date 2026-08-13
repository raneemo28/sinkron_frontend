import { ClassificationResult } from './mockClassifier';
import { ensureBertModelOnDisk, ensureArabertModelOnDisk } from './bertModelAssets';

let ort: any = null;

async function getOrt() {
  if (!ort) {
    for (let attempt = 0; attempt < 3; attempt++) {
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
      
      if (attempt < 2) {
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
          executionProviders: ['xnnpack', 'cpu'],
        });

        this.modelType = language === 'ar' ? 'arabert' : 'bert';
        this.loaded = true;
        console.log('[BERT] Model loaded successfully, type:', this.modelType);
      } catch (e) {
        console.error('Failed to load BERT/AraBERT model:', e);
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
      const tokens = this.tokenize(text);
      const inputIds = tokens.inputIds;
      const attentionMask = tokens.attentionMask;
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

  private tokenize(text: string): { inputIds: number[]; attentionMask: number[] } {
    const maxLength = 128;
    const lower = text.toLowerCase();

    const vocab = this.getVocabulary();
    const tokens: string[] = ['[CLS]'];

    const words = lower.split(/\s+/).filter(Boolean);
    for (const word of words) {
      if (tokens.length >= maxLength - 1) break;
      if (vocab[word]) {
        tokens.push(word);
      } else {
        tokens.push('[UNK]');
      }
    }

    tokens.push('[SEP]');

    const inputIds: number[] = [];
    const attentionMask: number[] = [];

    for (let i = 0; i < maxLength; i++) {
      if (i < tokens.length) {
        const token = tokens[i];
        const tokenId = vocab[token];
        inputIds.push(tokenId ?? 100);
        attentionMask.push(1);
      } else {
        inputIds.push(0);
        attentionMask.push(0);
      }
    }

    return { inputIds, attentionMask };
  }

  private getVocabulary(): Record<string, number> {
    const baseVocab: Record<string, number> = {
      '[PAD]': 0,
      '[UNK]': 100,
      '[CLS]': 101,
      '[SEP]': 102,
      'a': 1001, 'b': 1002, 'c': 1003, 'd': 1004, 'e': 1005,
      'f': 1006, 'g': 1007, 'h': 1008, 'i': 1009, 'j': 1010,
      'k': 1011, 'l': 1012, 'm': 1013, 'n': 1014, 'o': 1015,
      'p': 1016, 'q': 1017, 'r': 1018, 's': 1019, 't': 1020,
      'u': 1021, 'v': 1022, 'w': 1023, 'x': 1024, 'y': 1025, 'z': 1026,
    };

    const englishWords: Record<string, number> = {
      'happy': 2001, 'great': 2002, 'good': 2003, 'amazing': 2004,
      'wonderful': 2005, 'fantastic': 2006, 'excellent': 2007,
      'joy': 2008, 'love': 2009, 'excited': 2010, 'grateful': 2011,
      'blessed': 2012, 'hope': 2013, 'peaceful': 2014,
      'proud': 2015, 'confident': 2016, 'inspired': 2017,
      'motivated': 2018, 'optimistic': 2019,
      'sad': 3001, 'bad': 3002, 'awful': 3003, 'terrible': 3004,
      'horrible': 3005, 'depressed': 3006, 'anxious': 3007,
      'worried': 3008, 'stressed': 3009, 'overwhelmed': 3010,
      'lonely': 3011, 'angry': 3012, 'frustrated': 3013,
      'disappointed': 3014, 'hopeless': 3015, 'tired': 3016,
      'exhausted': 3017, 'pain': 3018, 'hurt': 3019,
      'suicidal': 3020, 'kill': 3021, 'myself': 3022,
      'self': 3023, 'harm': 3024, 'end': 3025, 'life': 3026,
      'thanks': 4001, 'ok': 4002, 'okay': 4003, 'sure': 4004,
    };

    const arabicWords: Record<string, number> = {
      'سعيد': 5001, 'رائع': 5002, 'جيد': 5003, 'ممتاز': 5004,
      'جميل': 5005, 'مبهج': 5006, 'متحمس': 5007,
      'شاكر': 5008, 'ممتن': 5009, 'أمل': 5010, 'سلام': 5011,
      'فخور': 5012, 'واثق': 5013, 'مستوحى': 5014,
      'راحة': 5015, 'سعادة': 5016, 'فرح': 5017, 'نجاح': 5018,
      'حزين': 6001, 'سيء': 6002, 'تعبان': 6003, 'مكتئب': 6004,
      'قلق': 6005, 'خائف': 6006, 'متوتر': 6007,
      'وحيد': 6008, 'غاضب': 6009, 'محبط': 6010,
      'يائس': 6011, 'متعب': 6012, 'منهك': 6013, 'ألم': 6014,
      'انتحار': 6015, 'أقتل': 6016, 'نفسي': 6017,
      'أؤذي': 6018, 'أنهي': 6019, 'حياتي': 6020,
      'شكرا': 7001, 'تمام': 7002, 'حسنا': 7003, 'أكيد': 7004, 'طيب': 7005,
    };

    return { ...baseVocab, ...englishWords, ...arabicWords };
  }
}

let cachedBertInstance: BertClassifierServiceImpl | null = null;

export async function getBertClassifier(): Promise<BertClassifierService> {
  if (!cachedBertInstance) {
    cachedBertInstance = new BertClassifierServiceImpl();
  }
  return cachedBertInstance;
}
