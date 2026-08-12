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
    if (this.loadedModels.has(name)) return;

    switch (name) {
      case 'llm':
        this.llm = new LlmService();
        try {
          await this.llm.loadModel();
        } catch {
          this.llm = new MockLlmService();
          await this.llm.loadModel();
        }
        break;
      case 'stt':
        await this.stt.loadModel();
        break;
      case 'tts':
        await this.tts.loadModel();
        break;
      case 'classifier':
        try {
          const bert = await getBertClassifier();
          if ('loadModel' in bert && typeof bert.loadModel === 'function') {
            await bert.loadModel(this.currentLanguage);
            this.bertClassifier = bert as BertClassifierServiceImpl;
            this.classifier = bert as any;
          } else {
            throw new Error('Invalid BERT classifier');
          }
        } catch {
          this.classifier = new ClassifierService();
          await this.classifier.loadModel();
        }
        break;
      default:
        throw new Error(`Unknown model: ${name}`);
    }

    this.loadedModels.add(name);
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
