import { db } from '../db/client';
import { syncQueue as syncQueueTable, localCompletionLog, localHabit, localCategory, localCommitment, localConversation } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import api from '../api/client';
import { commitmentsApi } from '../api/commitments.api';
import { AxiosResponse, AxiosError } from 'axios';
import { SYNC } from '../constants';

export async function incrementRetry(id: string) {
  await db.update(syncQueueTable).set({ retryCount: sql`${syncQueueTable.retryCount} + 1` }).where(eq(syncQueueTable.id, id));
}

interface SyncQueueItem {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  payload: string | null;
  retryCount: number;
}

interface CommitmentSyncPayload {
  title: string;
  scheduledTime: string;
  duration: number;
  daysOfWeek: string;
  intensity: number;
}

interface CategorySyncPayload {
  name: string;
  serverId?: string;
}

type SyncHandler = (item: SyncQueueItem) => Promise<AxiosResponse | void>;

interface SyncStrategy {
  entityType: string;
  handle(item: SyncQueueItem): Promise<AxiosResponse | void>;
  getTable(): any;
  checkDuplicate(item: SyncQueueItem): Promise<boolean>;
}

class CompletionLogStrategy implements SyncStrategy {
  entityType = 'local_completion_log';

  async handle(item: SyncQueueItem) {
    const log = await db.query.localCompletionLog.findFirst({ where: eq(localCompletionLog.id, item.entityId) });
    if (!log) return;
    return api.post('/habits/sync', {
      completions: [{ habitId: log.habitId, completedAt: log.date }],
    });
  }

  getTable() {
    return localCompletionLog;
  }

  async checkDuplicate(item: SyncQueueItem): Promise<boolean> {
    if (item.action !== 'create') return false;
    const payload = parsePayload(item.payload);
    const serverId = (payload?.serverId ?? undefined) as string | undefined;
    if (!serverId) return false;
    const existing = await db.query.localCompletionLog.findFirst({ where: (t: any) => eq(t.id, item.entityId) });
    return !!existing;
  }
}

class HabitStrategy implements SyncStrategy {
  entityType = 'local_habit';

  private handlers: Record<string, (payload: unknown, entityId: string) => Promise<AxiosResponse>> = {
    create: (payload) => api.post('/habits', payload as Record<string, unknown>),
    update: (payload, entityId) => api.patch(`/habits/${entityId}`, payload as Record<string, unknown>),
    delete: (_payload, entityId) => api.delete(`/habits/${entityId}`),
  };

  async handle(item: SyncQueueItem) {
    const handler = this.handlers[item.action];
    if (!handler) throw new Error(`Unsupported action for local_habit: ${item.action}`);
    return handler(parsePayload(item.payload), item.entityId);
  }

  getTable() {
    return localHabit;
  }

  async checkDuplicate(item: SyncQueueItem): Promise<boolean> {
    if (item.action !== 'create') return false;
    const payload = parsePayload(item.payload);
    const serverId = (payload?.serverId ?? undefined) as string | undefined;
    if (!serverId) return false;
    const existing = await db.query.localHabit.findFirst({ where: (t: any) => eq(t.serverId, serverId) });
    return !!existing;
  }
}

class CategoryStrategy implements SyncStrategy {
  entityType = 'local_category';

  private handlers: Record<string, (payload: unknown, entityId: string) => Promise<AxiosResponse>> = {
    create: (payload) => api.post('/categories', payload as CategorySyncPayload),
    update: (payload, entityId) => api.patch(`/categories/${entityId}`, payload as CategorySyncPayload),
    delete: (_payload, _entityId) => {
      const payload = parsePayload(_payload as string);
      const serverId = (payload?.serverId ?? undefined) as string | undefined;
      if (!serverId) return Promise.resolve({ status: 400, data: {} } as AxiosResponse);
      return api.delete(`/categories/${serverId}`);
    },
  };

  async handle(item: SyncQueueItem) {
    const handler = this.handlers[item.action];
    if (!handler) throw new Error(`Unsupported action for local_category: ${item.action}`);
    return handler(parsePayload(item.payload), item.entityId);
  }

  getTable() {
    return localCategory;
  }

  async checkDuplicate(item: SyncQueueItem): Promise<boolean> {
    if (item.action !== 'create') return false;
    const payload = parsePayload(item.payload);
    const serverId = (payload?.serverId ?? undefined) as string | undefined;
    if (!serverId) return false;
    const existing = await db.query.localCategory.findFirst({ where: (t: any) => eq(t.serverId, serverId) });
    return !!existing;
  }
}

class CommitmentStrategy implements SyncStrategy {
  entityType = 'local_commitment';

  private handlers: Record<string, (payload: unknown, entityId: string) => Promise<AxiosResponse>> = {
    create: (payload) => commitmentsApi.create(payload as CommitmentSyncPayload),
    update: (payload, entityId) => commitmentsApi.update(entityId, payload as CommitmentSyncPayload),
    delete: (_payload, entityId) => commitmentsApi.delete(entityId),
  };

  async handle(item: SyncQueueItem) {
    const handler = this.handlers[item.action];
    if (!handler) throw new Error(`Unsupported action for local_commitment: ${item.action}`);

    let entityId = item.entityId;
    if (item.action === 'update' || item.action === 'delete') {
      const localRecord = await db.query.localCommitment.findFirst({
        where: eq(localCommitment.id, item.entityId),
      });
      if (localRecord?.serverId) {
        entityId = localRecord.serverId;
      }
    }

    const rawPayload = parsePayload(item.payload);
    return handler(rawPayload, entityId);
  }

  getTable() {
    return localCommitment;
  }

  async checkDuplicate(item: SyncQueueItem): Promise<boolean> {
    if (item.action !== 'create') return false;
    const payload = parsePayload(item.payload);
    const serverId = (payload?.serverId ?? undefined) as string | undefined;
    if (!serverId) return false;
    const existing = await db.query.localCommitment.findFirst({ where: (t: any) => eq(t.serverId, serverId) });
    return !!existing;
  }
}

class ConversationStrategy implements SyncStrategy {
  entityType = 'local_conversation';

  async handle(item: SyncQueueItem) {
    const response = await api.post('/conversations/session', parsePayload(item.payload));
    if (response?.status < 300 && response.data?.id) {
      await db.update(localConversation).set({ serverId: response.data.id }).where(eq(localConversation.id, item.entityId));
    }
    return response;
  }

  getTable() {
    return localConversation;
  }

  async checkDuplicate(item: SyncQueueItem): Promise<boolean> {
    return false;
  }
}

const strategies = new Map<string, SyncStrategy>([
  ['local_completion_log', new CompletionLogStrategy()],
  ['local_habit', new HabitStrategy()],
  ['local_category', new CategoryStrategy()],
  ['local_commitment', new CommitmentStrategy()],
  ['local_conversation', new ConversationStrategy()],
]);

export function registerSyncStrategy(strategy: SyncStrategy) {
  strategies.set(strategy.entityType, strategy);
}

export function getSyncStrategy(entityType: string): SyncStrategy | undefined {
  return strategies.get(entityType);
}

export function getHandlers(): Record<string, SyncHandler> {
  const result: Record<string, SyncHandler> = {};
  for (const strategy of strategies.values()) {
    result[strategy.entityType] = (item) => strategy.handle(item);
  }
  return result;
}

export function getServerIdMap(): Record<string, any> {
  const result: Record<string, any> = {};
  for (const strategy of strategies.values()) {
    result[strategy.entityType] = strategy.getTable();
  }
  return result;
}

export async function checkDuplicate(item: SyncQueueItem): Promise<boolean> {
  const strategy = strategies.get(item.entityType);
  if (!strategy) return false;
  return strategy.checkDuplicate(item);
}

export function mapBackendCommitmentToLocal(backendData: unknown): Record<string, unknown> {
  if (!backendData || typeof backendData !== 'object') return {};
  const data = backendData as Record<string, unknown>;
  const scheduledTime = (data.scheduledTime as string) || '09:00';
  const duration = (data.duration as number) || 60;
  const [startH, startM] = scheduledTime.split(':').map(Number);
  const totalMinutes = startH * 60 + startM + duration;
  const endH = Math.floor(totalMinutes / 60);
  const endM = totalMinutes % 60;
  const endTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  return {
    title: data.title as string,
    startTime: scheduledTime,
    endTime: endTime,
    daysOfWeek: data.daysOfWeek as string,
    intensity: (data.intensity as number) ?? 1,
  };
}

export async function handleSlotConflict(item: SyncQueueItem, errorData: { code?: string; conflictingCommitment?: { title: string } }) {
  if (item.entityType === 'local_commitment') {
    const conflictTitle = errorData?.conflictingCommitment?.title ?? 'another commitment';
    await db.update(syncQueueTable).set({ payload: JSON.stringify({ ...parsePayload(item.payload), conflictTitle }) }).where(eq(syncQueueTable.id, item.id));
  }
  await incrementRetry(item.id);
}

export async function handleVersionConflict(item: SyncQueueItem, errorData: { code?: string; serverTimestamp?: number; serverData?: Record<string, unknown> }) {
  const payload = parsePayload(item.payload);
  const localTimestamp = payload?.updatedAt as number | undefined;
  const serverTimestamp = errorData?.serverTimestamp ?? 0;

  if (!localTimestamp || serverTimestamp > localTimestamp) {
    const strategy = strategies.get(item.entityType);
    const table = strategy?.getTable();
    if (table && item.action === 'update' && errorData?.serverData) {
      await db.update(table).set(errorData.serverData as any).where(eq(table.id, item.entityId));
    }
  }

  await incrementRetry(item.id);
}

export function parsePayload(raw: string | null): Record<string, unknown> {
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const handlers: Record<string, SyncHandler> = getHandlers();
export const serverIdMap: Record<string, any> = getServerIdMap();