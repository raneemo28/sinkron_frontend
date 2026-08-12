import { db } from '../client';
import { localCompletionLog } from '../schema';
import { eq } from 'drizzle-orm';

export async function getCompletionLogs(habitId: string) {
  return db.query.localCompletionLog.findMany({ where: eq(localCompletionLog.habitId, habitId) });
}