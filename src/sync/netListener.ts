import { useEffect, useRef, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { drainSyncQueue, getFailedSyncItems } from './syncQueue';
import { SYNC } from '../constants';

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function useNetListener() {
  const subscribed = useRef(false);

  const scheduleDrain = useCallback(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      debounceTimer = null;
      if (subscribed.current) return;
      subscribed.current = true;
      try {
        await drainSyncQueue();
      } finally {
        subscribed.current = false;
      }
    }, SYNC.DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        scheduleDrain();
      }
    });
    return () => unsubscribe();
  }, [scheduleDrain]);
}

export async function hasFailedSyncItems(): Promise<boolean> {
  const failed = await getFailedSyncItems();
  return failed.length > 0;
}

export async function clearFailedSyncItems() {
  const failed = await getFailedSyncItems();
  for (const item of failed) {
    await removeFailedItem(item.id);
  }
}

async function removeFailedItem(id: string) {
  const { db } = await import('../db/client');
  const { syncQueue: syncQueueTable } = await import('../db/schema');
  const { eq } = await import('drizzle-orm');
  await db.delete(syncQueueTable).where(eq(syncQueueTable.id, id));
}
