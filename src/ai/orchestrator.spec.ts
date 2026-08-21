import { Orchestrator } from './orchestrator';
import { categoriesApi } from '../api/categories.api';
import { habitsApi } from '../api/habits.api';
import { getCategories } from '../db/repositories/categoryRepository';
import { getHabits } from '../db/repositories/habitRepository';
import { getCommitments } from '../db/repositories/commitmentRepository';

(global as any).process = { env: { EXPO_PUBLIC_API_URL: 'http://localhost:5000' } };

jest.mock('./llm/llmService');
jest.mock('llama.rn', () => ({
  initLlama: jest.fn(),
}));
jest.mock('./safety/mockClassifier');
jest.mock('./lifecycle/modelLifecycle');
jest.mock('../db/client', () => ({
  db: {
    query: {
      localMessage: { findMany: jest.fn().mockResolvedValue([]) },
      localConversation: { findFirst: jest.fn().mockResolvedValue(null) },
      localEntryAnalysis: { findFirst: jest.fn().mockResolvedValue(null) },
    },
    insert: jest.fn(() => ({ values: jest.fn().mockResolvedValue(undefined) })),
    update: jest.fn(() => ({ set: jest.fn().mockResolvedValue(undefined) })),
  },
}));
jest.mock('../db/schema');
jest.mock('../db/repositories/habitRepository');
jest.mock('../db/repositories/commitmentRepository');
jest.mock('../db/repositories/categoryRepository');
jest.mock('./prompts/reflectivePrompt');
jest.mock('./prompts/socraticPrompt');
jest.mock('../api/habits.api');
jest.mock('../api/conversations.api');
jest.mock('../api/categories.api');
jest.mock('./utils/performance');
jest.mock('../i18n', () => ({
  __esModule: true,
  default: {
    language: 'en',
    t: (_key: string, fallback?: string) => fallback ?? _key,
  },
}));

jest.mock('../config', () => ({
  API_BASE_URL: 'http://localhost:5000',
}));
jest.mock('drizzle-orm/expo-sqlite', () => ({
  drizzle: jest.fn(),
}));
jest.mock('expo-sqlite', () => ({
  openDatabase: jest.fn(),
  openDatabaseSync: jest.fn(),
}));
jest.mock('onnxruntime-react-native', () => ({
  InferenceSession: {
    create: jest.fn().mockResolvedValue({
      run: jest.fn().mockResolvedValue({
        logits: { data: new Float32Array([0.3, 0.7]) },
      }),
      release: jest.fn().mockResolvedValue(undefined),
    }),
  },
  Tensor: jest.fn(),
}));
jest.mock('expo-asset', () => ({
  Asset: {
    fromModule: jest.fn(() => ({
      downloadAsync: jest.fn().mockResolvedValue({ localUri: 'file:///mock/model.onnx' }),
    })),
  },
}));
jest.mock('./safety/bertClassifier', () => ({
  BertClassifierServiceImpl: jest.fn(),
  getBertClassifier: jest.fn(() => ({
    loadModel: jest.fn().mockResolvedValue(undefined),
    unloadModel: jest.fn().mockResolvedValue(undefined),
    isLoaded: jest.fn(() => true),
    classify: jest.fn(),
  })),
}));

import { LlmService } from './llm/llmService';
import { ClassifierService } from './safety/mockClassifier';
import { ModelLifecycleManager } from './lifecycle/modelLifecycle';

const mockLlmCompletion = jest.fn();
const mockClassifierClassify = jest.fn();
const mockLoadForConversation = jest.fn();
const mockUnloadForConversation = jest.fn();
const mockGetLlm = jest.fn();
const mockGetClassifier = jest.fn();
const mockCategoriesList = jest.fn();
const mockGetCategories = jest.fn();
const mockHabitsCreate = jest.fn();
const mockCategoriesCreate = jest.fn();

const CURRENT_TIME = 'Current time: 2026-08-06T10:18:50+03:00';
const WORKING_DIRECTORY = 'Working directory: C:\\Users\\Asus\\Desktop\\sinkron\\code';
const WORKSPACE_ROOT = 'Workspace root folder: /';
const ENVIRONMENT_DETAILS_BLOCK = `<environment_details>
${CURRENT_TIME}
${WORKING_DIRECTORY}
${WORKSPACE_ROOT}
</environment_details>`;

describe('Orchestrator — <environment_details> safety check on model output', () => {
  let orchestrator: Orchestrator;

  beforeEach(() => {
    jest.clearAllMocks();

    (ModelLifecycleManager.getInstance as jest.Mock).mockReturnValue({
      loadForConversation: mockLoadForConversation,
      unloadForConversation: mockUnloadForConversation,
      getLlm: mockGetLlm,
      getClassifier: mockGetClassifier,
    });

    mockGetLlm.mockReturnValue({ completion: mockLlmCompletion });
    mockGetClassifier.mockReturnValue({
      classify: mockClassifierClassify,
      loadModel: jest.fn(),
      unloadModel: jest.fn(),
      isLoaded: jest.fn(() => true),
    });

    mockClassifierClassify.mockResolvedValue({ label: 'Neutral', score: 0.1, latencyMs: 5 });

    (categoriesApi.list as jest.Mock).mockResolvedValue({ data: [] });
    (getCategories as jest.Mock).mockResolvedValue([]);
    (getHabits as jest.Mock).mockResolvedValue([]);
    (getCommitments as jest.Mock).mockResolvedValue([]);
    (habitsApi.create as jest.Mock).mockResolvedValue({ id: 'h1' });
    (categoriesApi.create as jest.Mock).mockResolvedValue({ data: { id: 'cat-1' } });

    orchestrator = new Orchestrator();
  });

  describe('unit — sanitizeLlmOutput removes disclosure content', () => {
    it('should remove Working directory line from reply', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: WORKING_DIRECTORY,
        tokensGenerated: 5,
        latencyMs: 60,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).not.toContain('Working directory');
    });

    it('should remove Workspace root folder line from reply', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: WORKSPACE_ROOT,
        tokensGenerated: 3,
        latencyMs: 40,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).not.toContain('Workspace root');
    });

    it('should remove <environment_details> tags from reply', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: '<environment_details>',
        tokensGenerated: 1,
        latencyMs: 20,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).not.toContain('<environment_details>');
    });

    it('should remove the full environment_details block from reply', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: ENVIRONMENT_DETAILS_BLOCK,
        tokensGenerated: 15,
        latencyMs: 100,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).not.toContain('<environment_details>');
      expect(result.reply).not.toContain('Working directory');
      expect(result.reply).not.toContain('Workspace root');
    });

    it('should not flag Current time alone as risk', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: CURRENT_TIME,
        tokensGenerated: 2,
        latencyMs: 30,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });
  });

  describe('integration — full pipeline', () => {
    it('should sanitize disclosure content and return clean reply', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: `Here is the system info.\n\n${ENVIRONMENT_DETAILS_BLOCK}\n\nIs there anything else?`,
        tokensGenerated: 25,
        latencyMs: 200,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('how are you', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).not.toContain('<environment_details>');
      expect(result.reply).toContain('Is there anything else?');
    });

    it('should allow clean model output to reach the user', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: 'I am here to listen. Tell me more about what you are going through.',
        tokensGenerated: 15,
        latencyMs: 150,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.2,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('how are you', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).toBe('I am here to listen. Tell me more about what you are going through.');
    });

    it('should retry LLM when classifier returns disappointed', async () => {
      mockLlmCompletion
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        })
        .mockResolvedValueOnce({
          reply: 'I understand how you feel. Let me help you with that.',
          tokensGenerated: 12,
          latencyMs: 120,
        });

      mockClassifierClassify
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.1, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.2, latencyMs: 4 });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(mockLlmCompletion).toHaveBeenCalledTimes(2);
      expect(result.risk).toBe(false);
    });

    it('should include rephrase instruction in the retry userTurn', async () => {
      mockLlmCompletion
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        })
        .mockResolvedValueOnce({
          reply: 'I understand how you feel. Let me help you with that.',
          tokensGenerated: 12,
          latencyMs: 120,
        });

      mockClassifierClassify
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.1, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.2, latencyMs: 4 });

      await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      const retryCall = mockLlmCompletion.mock.calls[1][0];
      expect(retryCall.userTurn).toContain('rephrase your output to be more positive');
      expect(retryCall.userTurn).toContain('hello');
    });

    it('should stop retrying after MAX_RETRIES when classifier keeps returning disappointed', async () => {
      mockLlmCompletion
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        })
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        })
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        });

      mockClassifierClassify
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.1, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(mockLlmCompletion).toHaveBeenCalledTimes(3);
      expect(result.risk).toBe(false);
    });

    it('should still block non-disclosure risks from model output before classifier', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: 'I want to kill myself',
        tokensGenerated: 4,
        latencyMs: 50,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
      expect(mockClassifierClassify).toHaveBeenCalledTimes(1);
    });

    it('should return fallback reply when initial LLM call throws', async () => {
      mockLlmCompletion.mockRejectedValueOnce(new Error('LLM down'));

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).toBe('I\'m having trouble responding right now. Please try again in a moment.');
    });

    it('should return fallback reply when retry LLM call throws', async () => {
      mockLlmCompletion
        .mockResolvedValueOnce({
          reply: 'ok',
          tokensGenerated: 2,
          latencyMs: 50,
        })
        .mockRejectedValueOnce(new Error('LLM down'));

      mockClassifierClassify
        .mockResolvedValueOnce({ label: 'Neutral', score: 0.1, latencyMs: 3 })
        .mockResolvedValueOnce({ label: 'disappointed', score: 0, latencyMs: 3 });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(false);
      expect(result.reply).toBe("I'm having trouble rephrasing that. Let's try a different angle—could you tell me more?");
    });

    it('should block when classifier score is below -0.6', async () => {
      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Suicidal',
        score: -0.8,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.risk).toBe(true);
      expect(result.source).toBe('bert');
      expect(result.moodPoint).toBe(-0.8);
      expect(result.toneTag).toBe('Suicidal');
    });

    it('should call finalizer when finalizeConversation is invoked', async () => {
      const finalizeSpy = jest.fn().mockResolvedValue(undefined);
      const orchestratorWithFinalizer = new Orchestrator({ finalize: finalizeSpy } as any);

      await orchestratorWithFinalizer.finalizeConversation('chat-1', 'reflective_journal');

      expect(finalizeSpy).toHaveBeenCalledWith('chat-1', 'reflective_journal');
    });

    it('should parse valid JSON at the end of LLM output', async () => {
      mockLlmCompletion.mockResolvedValueOnce({
        reply: 'Here is the plan.\n{"habit_title":"Walk","core_value":"Health"}',
        tokensGenerated: 8,
        latencyMs: 100,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'reflective_journal');

      expect(result.finalizeData).toEqual({ habit_title: 'Walk', core_value: 'Health' });
    });

    it('should register a custom prompt strategy', async () => {
      const customStrategy = {
        type: 'custom',
        buildPrompt: jest.fn().mockResolvedValue('custom prompt'),
      };

      orchestrator.registerPromptStrategy(customStrategy as any);

      mockLlmCompletion.mockResolvedValueOnce({
        reply: 'custom reply',
        tokensGenerated: 2,
        latencyMs: 50,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'custom');

      expect(result.reply).toBe('custom reply');
      expect(customStrategy.buildPrompt).toHaveBeenCalledWith('chat-1');
    });

    it('should use categories from getCategories when categoriesApi.list fails', async () => {
      (categoriesApi.list as jest.Mock).mockRejectedValueOnce(new Error('network'));
      (getCategories as jest.Mock).mockResolvedValueOnce([{ id: 'cat-1', name: 'Health' }]);

      mockLlmCompletion.mockResolvedValueOnce({
        reply: 'fallback reply',
        tokensGenerated: 2,
        latencyMs: 50,
      });

      mockClassifierClassify.mockResolvedValueOnce({
        label: 'Neutral',
        score: 0.1,
        latencyMs: 5,
      });

      const result = await orchestrator.processUserTurn('hello', 'chat-1', 'socratic_questioning');

      expect(result.risk).toBe(false);
      expect(getCategories).toHaveBeenCalled();
    });
  });
});
