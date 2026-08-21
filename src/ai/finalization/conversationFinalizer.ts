import { eq, inArray } from 'drizzle-orm';
import { localConversation, localMessage, localEntryAnalysis } from '../../db/schema';
import { db } from '../../db/client';
import { createHabit } from '../../db/repositories/habitRepository';
import { conversationsApi } from '../../api/conversations.api';
import { categoriesApi } from '../../api/categories.api';
import { getCategories } from '../../db/repositories/categoryRepository';

export interface IConversationFinalizer {
  finalize(conversationId: string, type: string): Promise<void>;
}

export class ConversationFinalizer implements IConversationFinalizer {
  constructor(
    private readonly getUserCategories = getCategories,
  ) {}

  async finalize(conversationId: string, type: string): Promise<void> {
    const conversation = await db.query.localConversation.findFirst({
      where: eq(localConversation.id, conversationId),
    });
    if (!conversation) return;

    if (type === 'socratic_questioning') {
      await this.finalizeSocratic(conversationId);
    }

    if (type === 'reflective_journal') {
      await this.finalizeReflectiveJournal(conversationId);
    }

    await db.update(localConversation).set({ status: 'finalized' }).where(eq(localConversation.id, conversationId));
  }

  private async finalizeSocratic(conversationId: string): Promise<void> {
    const messages = await db.query.localMessage.findMany({
      where: eq(localMessage.conversationId, conversationId),
    });
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!lastAssistant) return;

    const parsed = tryParseFinalJson(lastAssistant.content) as { habit_title?: string; category_id?: string; commitment?: boolean; commitment_intensity?: number; plan_type?: string; core_value?: string; schedule?: { duration_minutes?: number; days_of_week?: string; scheduled_time?: string } } | null;
    if (!parsed || !parsed.habit_title) return;

    let categoryId = parsed.category_id;

    if (!categoryId) {
      const cats = await this.getUserCategories();
      if (cats.length === 0) {
        const created = await categoriesApi.create({ name: 'Default' });
        categoryId = created.data.id;
      } else {
        categoryId = cats[0].id;
      }
    }

    const hasCommitment = parsed.commitment === true;

    if (!parsed.core_value) return;

    await createHabit({
      title: parsed.habit_title,
      frequency: 'daily',
      planType: (parsed.plan_type as 'CONSISTENT' | 'BUILD' | 'CHALLENGE') || 'CONSISTENT',
      categoryId: categoryId!,
      coreValue: parsed.core_value,
      scheduledTime: hasCommitment ? (to24Hour(parsed.schedule?.scheduled_time) ?? undefined) : undefined,
      duration: hasCommitment ? (parsed.schedule?.duration_minutes?.toString()) : undefined,
      intensity: hasCommitment ? (parsed.commitment_intensity ) : undefined,
      daysOfWeek: hasCommitment ? (parsed.schedule?.days_of_week || 'MON,TUE,WED,THU,FRI,SAT,SUN') : undefined,
    });
  }

  private async finalizeReflectiveJournal(conversationId: string): Promise<void> {
    const conversation = await db.query.localConversation.findFirst({
      where: eq(localConversation.id, conversationId),
    });
    const serverId = conversation?.serverId;
    if (!serverId) {
      throw new Error('Conversation not yet synced to backend; cannot finalize');
    }

    const messages = await db.query.localMessage.findMany({
      where: eq(localMessage.conversationId, conversationId),
      columns: { id: true },
    });
    const messageIds = messages.map((m: { id: string }) => m.id);
    if (messageIds.length === 0) return;

    const entries = await db.query.localEntryAnalysis.findMany({
      where: inArray(localEntryAnalysis.messageId, messageIds),
    });
    await conversationsApi.finalizeSession(
      serverId,
      entries.map((e: any) => ({ moodRating: e.moodRating, toneTag: e.emotionDetected, cbtTechnique: e.cbtTechniqueSuggested }))
    );
  }
}

function tryParseFinalJson(text: string): Record<string, unknown> | null {
  try {
    const start = text.indexOf('{');
    if (start < 0) return null;

    let depth = 0;
    let end = start;
    for (let i = start; i < text.length; i++) {
      if (text[i] === '{') depth++;
      if (text[i] === '}') depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }

    if (end > start) {
      const jsonStr = text.slice(start, end);
      return JSON.parse(jsonStr);
    }
  } catch {
    // ignore parse error
  }
  return null;
}

function to24Hour(time: string | undefined | null): string | null {
  if (!time) return null;
  const trimmed = time.trim();
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return trimmed;
  let hours = Number(match[1]);
  const minutes = match[2];
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
}
