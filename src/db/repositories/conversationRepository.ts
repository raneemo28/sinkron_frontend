import { db } from '../client';
import { localConversation, localMessage, localEntryAnalysis, syncQueue } from '../schema';
import { eq } from 'drizzle-orm';
import { createId } from '../utils/id';

export async function startSession(userId: string, type: string, triggerReason?: string) {
  const id = createId();
  try {
    await db.insert(localConversation).values({ id, userId, type, triggerReason, isSynced: false });
  } catch (e) {
    console.error('Failed to insert conversation with userId, retrying without userId:', e);
    await db.insert(localConversation).values({ id, type, triggerReason, isSynced: false });
  }
  await db.insert(syncQueue).values({
    id: createId(),
    entityType: 'local_conversation',
    entityId: id,
    action: 'create',
    payload: JSON.stringify({ userId, type, triggerReason, updatedAt: Date.now() }),
  });
  return { id, userId, type, status: 'active', triggerReason };
}

export async function getConversation(id: string) {
  return db.query.localConversation.findFirst({ where: eq(localConversation.id, id) });
}

export async function addMessage(conversationId: string, role: 'user' | 'assistant', content: string) {
  const id = createId();
  await db.insert(localMessage).values({ id, conversationId, role, content });
  return { id, conversationId, role, content };
}

export async function getMessages(conversationId: string) {
  return db.query.localMessage.findMany({ where: eq(localMessage.conversationId, conversationId) });
}

export async function saveEntryAnalysis(messageId: string, moodRating?: number, emotionDetected?: string, cbtTechniqueSuggested?: string) {
  const id = createId();
  await db.insert(localEntryAnalysis).values({ id, messageId, moodRating, emotionDetected, cbtTechniqueSuggested, isSynced: false });
  // Entry analysis is transient; it will be sent via finalizeSession, not via sync queue
  return { id, messageId, moodRating, emotionDetected, cbtTechniqueSuggested };
}

export async function updateConversationServerId(id: string, serverId: string) {
  await db.update(localConversation).set({ serverId }).where(eq(localConversation.id, id));
}