import { LlmService, ILlmService } from '../llm/llmService';
import { LlmService as MockLlmService } from '../llm/mockLlmService';
import { SttService } from '../stt/mockSttService';
import { TtsService } from '../tts/mockTtsService';
import { ClassifierService } from '../safety/mockClassifier';
import { BertClassifierServiceImpl, getBertClassifier } from '../safety/bertClassifier';

export class ModelLifecycleManager {
  private static instance: ModelLifecycleManager;
  private llm: ILlmService = new LlmService();
  private stt = new SttService();
  private tts = new TtsService();
  private classifier: ClassifierService = new ClassifierService();
  private bertClassifier: BertClassifierServiceImpl | null = null;
  private loadedModels = new Set<string>();
  private currentLanguage: 'en' | 'ar' = 'en';

  static getInstance(): ModelLifecycleManager {
    if (!ModelLifecycleManager.instance) {
      ModelLifecycleManager.instance = new ModelLifecycleManager();
    }
    return ModelLifecycleManager.instance;
  }

  static resetInstance() {
    ModelLifecycleManager.instance = null as any;
  }

  getLlm() {
    return this.llm;
  }

  getStt() {
    return this.stt;
  }

  getTts() {
    return this.tts;
  }

  getClassifier() {
    return this.classifier;
  }

  setLanguage(language: 'en' | 'ar') {
    this.currentLanguage = language;
  }

  isModelLoaded(name: string) {
    return this.loadedModels.has(name);
  }

  async loadModel(name: string): Promise<void> {
    console.log('[Lifecycle] loadModel called:', name, 'already loaded:', this.loadedModels.has(name));
    if (this.loadedModels.has(name)) return;

    switch (name) {
      case 'llm':
        console.log('[Lifecycle] Loading LLM model...');
        this.llm = new LlmService();
        try {
          await this.llm.loadModel();
          console.log('[Lifecycle] Real LLM loaded successfully');
        } catch (e) {
          console.log('[Lifecycle] Real LLM failed, falling back to mock:', e);
          this.llm = new MockLlmService();
          await this.llm.loadModel();
          console.log('[Lifecycle] Mock LLM loaded');
        }
        break;
      case 'stt':
        console.log('[Lifecycle] Loading STT model...');
        await this.stt.loadModel();
        console.log('[Lifecycle] STT loaded');
        break;
      case 'tts':
        console.log('[Lifecycle] Loading TTS model...');
        await this.tts.loadModel();
        console.log('[Lifecycle] TTS loaded');
        break;
      case 'classifier':
        console.log('[Lifecycle] Loading classifier...');
        try {
          const bert = await getBertClassifier();
          console.log('[Lifecycle] Got BERT classifier, loading model for language:', this.currentLanguage);
          if ('loadModel' in bert && typeof bert.loadModel === 'function') {
            await bert.loadModel(this.currentLanguage);
            console.log('[Lifecycle] BERT loadModel completed, isLoaded:', bert.isLoaded());
            if (bert.isLoaded()) {
              this.bertClassifier = bert as BertClassifierServiceImpl;
              this.classifier = bert as any;
              console.log('[Lifecycle] Using BERT classifier');
            } else {
              console.log('[Lifecycle] BERT not loaded after loadModel, falling back');
              throw new Error('BERT classifier not available');
            }
          } else {
            throw new Error('Invalid BERT classifier');
          }
        } catch (e) {
          console.log('[Lifecycle] BERT classifier failed, falling back to rule-based:', e);
          this.classifier = new ClassifierService();
          await this.classifier.loadModel();
          console.log('[Lifecycle] Rule-based classifier loaded');
        }
        break;
      default:
        throw new Error(`Unknown model: ${name}`);
    }

    this.loadedModels.add(name);
    console.log('[Lifecycle] Model loaded and added to set:', name, 'total loaded:', this.loadedModels.size);
  }

  async unloadModel(name: string): Promise<void> {
    if (!this.loadedModels.has(name)) return;

    switch (name) {
      case 'llm':
        await this.llm.unloadModel();
        break;
      case 'stt':
        await this.stt.unloadModel();
        break;
      case 'tts':
        await this.tts.unloadModel();
        break;
      case 'classifier':
        if (this.bertClassifier) {
          await this.bertClassifier.unloadModel();
          this.bertClassifier = null;
        }
        this.classifier = new ClassifierService();
        break;
    }

    this.loadedModels.delete(name);
  }

  async loadForConversation(language?: 'en' | 'ar') {
    if (language) {
      this.setLanguage(language);
    }
    await this.loadModel('classifier');
    await this.loadModel('llm');
  }

  async unloadForConversation() {
    await this.unloadModel('llm');
  }

  async loadForStt() {
    await this.loadModel('stt');
  }

  async unloadForStt() {
    await this.unloadModel('stt');
  }

  async loadForTts() {
    await this.loadModel('tts');
  }

  async unloadForTts() {
    await this.unloadModel('tts');
  }

  getLoadedModels() {
    return Array.from(this.loadedModels);
  }
}
