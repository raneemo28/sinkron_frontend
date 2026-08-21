import { scanText, sanitizeLlmOutput } from './safety/ruleEngine';
import { localMessage, localEntryAnalysis, localConversation, syncQueue } from '../db/schema';
import { db } from '../db/client';
import { createId } from '../db/utils/id';
import { ModelLifecycleManager } from './lifecycle/modelLifecycle';
import { performanceTracker } from './utils/performance';
import { getHabits } from '../db/repositories/habitRepository';
import { getCommitments } from '../db/repositories/commitmentRepository';
import { getCategories } from '../db/repositories/categoryRepository';
import { categoriesApi } from '../api/categories.api';
import { buildReflectivePrompt } from './prompts/reflectivePrompt';
import { buildSocraticPrompt } from './prompts/socraticPrompt';
import { CbtTechniqueDetector } from './utils/cbtTechniqueDetector';
import { IConversationFinalizer, ConversationFinalizer } from './finalization/conversationFinalizer';
import { eq } from 'drizzle-orm';
import i18n from '../i18n';

export interface OrchestratorResult {
  risk: boolean;
  source: string;
  reply?: string;
  moodPoint?: number;
  toneTag?: string;
  finalizeData?: Record<string, unknown>;
}

interface LocalMessage {
  id: string;
  conversationId: string | null;
  role: string;
  content: string;
  createdAt: Date;
}

interface Category {
  id: string;
  name: string;
}

interface Habit {
  title: string;
  frequency: string;
  planType: string;
}

interface Commitment {
  title: string;
  daysOfWeek: string;
  startTime: string;
  endTime: string;
}

interface LlmCompletionResult {
  reply: string;
  latencyMs: number;
  tokensGenerated?: number;
}

interface PromptStrategy {
  type: string;
  buildPrompt(conversationId: string): Promise<string>;
}

class SocraticPromptStrategy implements PromptStrategy {
  type = 'socratic_questioning';

  async buildPrompt(conversationId: string): Promise<string> {
    const commitments = await getCommitments();
    const existingContext = commitments.length > 0
      ? commitments.map((c: Commitment) => `- ${c.title}: ${c.daysOfWeek} ${c.startTime}-${c.endTime}`).join('\n')
      : 'None';

    const categories = await this.getUserCategories();
    const categoriesContext = categories.length > 0
      ? categories.map((c: Category) => `- ${c.name} (id: ${c.id})`).join('\n')
      : 'None';

    return buildSocraticPrompt({
      existingCommitments: existingContext,
      userCategories: categoriesContext,
    });
  }

  private async getUserCategories(): Promise<Category[]> {
    try {
      const response = await categoriesApi.list();
      return response.data || [];
    } catch {
      try {
        return await getCategories();
      } catch {
        return [];
      }
    }
  }
}

class ReflectivePromptStrategy implements PromptStrategy {
  type = 'reflective';

  async buildPrompt(conversationId: string): Promise<string> {
    const conversation = await db.query.localConversation.findFirst({
      where: eq(localConversation.id, conversationId),
    });

    const [habits, commitments] = await Promise.all([getHabits(), getCommitments()]);

    return buildReflectivePrompt({
      triggerReason: conversation?.triggerReason,
      activeHabits: (habits || []).map((h: Habit) => `${h.title} (${h.frequency}, ${h.planType})`),
      upcomingCommitments: (commitments || []).map(
        (c: Commitment) => `${c.title} on ${c.daysOfWeek} at ${c.startTime}-${c.endTime}`
      ),
    });
  }
}

export class Orchestrator {
  private lifecycle: ModelLifecycleManager;
  private categoriesCache: { categories: Category[]; timestamp: number } | null = null;
  private readonly CATEGORIES_CACHE_TTL = 5 * 60 * 1000;
  private finalizer: IConversationFinalizer;
  private promptStrategies: Map<string, PromptStrategy>;

  constructor(finalizer?: IConversationFinalizer) {
    this.lifecycle = ModelLifecycleManager.getInstance();
    this.finalizer = finalizer ?? new ConversationFinalizer();
    this.promptStrategies = new Map<string, PromptStrategy>([
      ['socratic_questioning', new SocraticPromptStrategy()],
      ['reflective', new ReflectivePromptStrategy()],
    ]);
  }

  registerPromptStrategy(strategy: PromptStrategy) {
    this.promptStrategies.set(strategy.type, strategy);
  }

  private async buildSystemPrompt(conversationId: string, type: string): Promise<string> {
    const strategy = this.promptStrategies.get(type) || this.promptStrategies.get('reflective')!;
    return strategy.buildPrompt(conversationId);
  }

  async processUserTurn(text: string, conversationId: string, type: string): Promise<OrchestratorResult> {
    const ruleHit = scanText(text);
    if (ruleHit.risk) return { risk: true, source: ruleHit.source };

    const classification = await this.lifecycle.getClassifier().classify(text);
    performanceTracker.recordInference({
      modelName: 'classifier',
      latencyMs: classification.latencyMs,
      confidence: classification.score,
      timestamp: Date.now(),
    });

    if (classification.label === 'Suicidal' || classification.score < -0.6) {
      return { risk: true, source: 'bert', moodPoint: classification.score, toneTag: classification.label };
    }

    const priorMessages = await db.query.localMessage.findMany({
      where: eq(localMessage.conversationId, conversationId),
    });
    const history = priorMessages.map((m: LocalMessage) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    await addMessage(conversationId, 'user', text);

    const systemPrompt = await this.buildSystemPrompt(conversationId, type);

    const MAX_RETRIES = 3;
    const REPHRASE_INSTRUCTION = 'rephrase your output to be more positive and reply with the same language you were using';

    let llmResult: LlmCompletionResult;
    try {
      llmResult = await this.lifecycle.getLlm().completion({
        systemPrompt,
        history,
        userTurn: text,
      });
    } catch (e) {
      console.error('LLM completion failed:', e);
      return {
        risk: false,
        source: 'none',
        reply: i18n.t('journal.aiError', "I'm having trouble responding right now. Please try again in a moment."),
        moodPoint: classification.score,
        toneTag: classification.label,
      };
    }

    llmResult.reply = sanitizeLlmOutput(llmResult.reply);

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const outputRuleHit = scanText(llmResult.reply);
      if (outputRuleHit.risk) {
        return { risk: true, source: outputRuleHit.source };
      }

      const outputClassification = await this.lifecycle.getClassifier().classify(llmResult.reply);
      performanceTracker.recordInference({
        modelName: 'classifier',
        latencyMs: outputClassification.latencyMs,
        confidence: outputClassification.score,
        timestamp: Date.now(),
      });

      if (outputClassification.label === 'disappointed') {
        if (attempt < MAX_RETRIES - 1) {
          try {
            llmResult = await this.lifecycle.getLlm().completion({
              systemPrompt,
              history,
              userTurn: `${text}\n\n${REPHRASE_INSTRUCTION}`,
            });
          } catch {
            return {
              risk: false,
              source: 'none',
              reply: i18n.t('journal.aiRephraseError', "I'm having trouble rephrasing that. Let's try a different angle—could you tell me more?"),
              moodPoint: classification.score,
              toneTag: classification.label,
            };
          }
          continue;
        }
      }

      break;
    }

    performanceTracker.recordInference({
      modelName: 'llm',
      latencyMs: llmResult.latencyMs,
      tokensGenerated: llmResult.tokensGenerated,
      timestamp: Date.now(),
    });

    const assistantMessageId = await addMessage(conversationId, 'assistant', llmResult.reply);
    const cbtTechnique = CbtTechniqueDetector.detect(llmResult.reply);
    await saveEntryAnalysis(assistantMessageId, classification.score, classification.label, cbtTechnique);

    const finalizeData = tryParseFinalJson(llmResult.reply) as Record<string, unknown> | undefined;

    return {
      risk: false,
      source: 'none',
      reply: llmResult.reply,
      moodPoint: classification.score,
      toneTag: classification.label,
      finalizeData,
    };
  }

  async finalizeConversation(conversationId: string, type: string) {
    await this.finalizer.finalize(conversationId, type);
  }
}

async function addMessage(conversationId: string, role: 'user' | 'assistant', content: string) {
  const id = createId();
  await db.insert(localMessage).values({ id, conversationId, role, content, createdAt: new Date() });
  return id;
}

async function saveEntryAnalysis(messageId: string, moodRating: number, emotionDetected: string, cbtTechniqueSuggested?: string) {
  const id = createId();
  await db.insert(localEntryAnalysis).values({ id, messageId, moodRating, emotionDetected, cbtTechniqueSuggested, isSynced: false });
  // Removed dead syncQueue insert: entry analysis is finalized via conversationsApi
  return { id, messageId, moodRating, emotionDetected, cbtTechniqueSuggested };
}

function tryParseFinalJson(text: string): Record<string, unknown> | null {
  try {
    const start = text.lastIndexOf('{');
    const end = text.lastIndexOf('}') + 1;
    if (start >= 0 && end > start) {
      const jsonStr = text.slice(start, end);
      return JSON.parse(jsonStr);
    }
  } catch {
    // ignore parse error
  }
  return null;
}
