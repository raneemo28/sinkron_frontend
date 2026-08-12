import { db } from '../db/client';
import { syncQueue as syncQueueTable } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import { AxiosResponse } from 'axios';
import { SYNC } from '../constants';
import { handlers, serverIdMap, checkDuplicate, handleSlotConflict, handleVersionConflict, parsePayload } from './syncQueueHandlers';

export async function getPendingSyncItems() {
  return db.query.syncQueue.findMany({ orderBy: (t: any) => t.createdAt });
}

export async function getFailedSyncItems() {
  return db.query.syncQueue.findMany({ where: sql`${syncQueueTable.retryCount} >= ${SYNC.MAX_RETRIES}` });
}

export async function removeSyncItem(id: string) {
  await db.delete(syncQueueTable).where(eq(syncQueueTable.id, id));
}

export async function incrementRetry(id: string) {
  await db.update(syncQueueTable).set({ retryCount: sql`${syncQueueTable.retryCount} + 1` }).where(eq(syncQueueTable.id, id));
}

export async function drainSyncQueue() {
  const items = await getPendingSyncItems();
  const batchSize = SYNC.BATCH_SIZE;

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize).filter((item: any) => item.retryCount < SYNC.MAX_RETRIES);

    const results = await Promise.allSettled(
      batch.map((item: any) => processSyncItem(item))
    );

    for (let j = 0; j < results.length; j++) {
      const result = results[j];
      const item = batch[j];
      if (result.status === 'rejected') {
        await incrementRetry(item.id);
      }
    }
  }
}

async function processSyncItem(item: typeof syncQueueTable.$inferSelect): Promise<void> {
  const syncItem = {
    id: item.id,
    entityType: item.entityType,
    entityId: item.entityId,
    action: item.action,
    payload: item.payload,
    retryCount: item.retryCount,
  };

  const isDuplicate = await checkDuplicate(syncItem);
  if (isDuplicate) {
    await removeSyncItem(item.id);
    return;
  }

  const handler = handlers[syncItem.entityType];
  if (!handler) return;

  const response = await handler(syncItem);

  if (response?.status === 409) {
    const errorData = (response as AxiosResponse<{ code?: string; serverTimestamp?: number }>).data;
    if (errorData?.code === 'slot_taken') {
      await handleSlotConflict(syncItem, errorData);
      return;
    }
    if (errorData?.code === 'conflict') {
      await handleVersionConflict(syncItem, errorData);
      return;
    }
  }

  if (response && response.status < 300) {
    if (syncItem.action === 'create') {
      const serverId = response.data?.id as string | undefined;
      if (serverId) {
        const table = serverIdMap[syncItem.entityType];
        if (table) {
          await db.update(table).set({ serverId }).where(eq(table.id, syncItem.entityId));
        }
      }
    }
    await removeSyncItem(item.id);
  } else {
    await incrementRetry(item.id);
  }
}
