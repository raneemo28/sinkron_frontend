import { db } from '../client';
import { localHabit, localCategory, localCompletionLog, localStreak, globalStreak, localBadge, localUserBadge, localConversation, localMessage, localEntryAnalysis, syncQueue, localCommitment, localSession } from '../schema';
import { sql } from 'drizzle-orm';

const TABLES_TO_CLEAR = [
  localMessage,
  localEntryAnalysis,
  localConversation,
  localCompletionLog,
  localStreak,
  globalStreak,
  localBadge,
  localUserBadge,
  localHabit,
  localCategory,
  localCommitment,
  syncQueue,
];

const TABLES_TO_PRESERVE = [
  localSession,
];

export async function clearAllLocalData() {
  await db.transaction(async (tx: any) => {
    for (const table of TABLES_TO_CLEAR) {
      await tx.delete(table);
    }
  });
}

export async function clearLocalDataExceptSession() {
  await db.transaction(async (tx: any) => {
    for (const table of TABLES_TO_CLEAR) {
      await tx.delete(table);
    }
  });
}
