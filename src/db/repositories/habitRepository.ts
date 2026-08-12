import { db } from '../client';
import { localCompletionLog, localHabit, localStreak, syncQueue } from '../schema';
import { eq } from 'drizzle-orm';
import { createId } from '../utils/id';
import { computeStreak } from '../../utils/streakCalculator';
import { cancelDaily6PmReminder } from '../../notifications';

export async function createHabit(data: { title: string; frequency: string; planType: string; categoryId?: string; coreValue?: string }) {
  const habit = { id: createId(), ...data, isDeleted: false, isSynced: false, createdAt: new Date() };
  await db.insert(localHabit).values(habit);
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_habit', entityId: habit.id, action: 'create' });
  return habit;
}

export async function completeHabit(habitId: string, date: string) {
  const log = { id: createId(), habitId, date, completedAt: new Date(), isSynced: false };
  await db.insert(localCompletionLog).values(log);
  
  // Recalculate streak values locally
  await recalcLocalStreak(habitId);
  
  // Cancel 6:00 PM reminder since at least one habit is completed today
  const todayStr = new Date().toISOString().split('T')[0];
  if (date === todayStr) {
    await cancelDaily6PmReminder();
  }

  await db.insert(syncQueue).values({ 
    id: createId(), 
    entityType: 'local_completion_log', 
    entityId: log.id, 
    action: 'create' 
  });
  return log;
}

export async function getCompletionLogs(habitId: string) {
  return db.query.localCompletionLog.findMany({ where: eq(localCompletionLog.habitId, habitId) });
}

export async function getStreak(habitId: string) {
  return db.query.localStreak.findFirst({ where: eq(localStreak.habitId, habitId) });
}

export async function getHabits() {
  return db.query.localHabit.findMany({ where: eq(localHabit.isDeleted, false) });
}

export async function getHabit(id: string) {
  return db.query.localHabit.findFirst({ where: eq(localHabit.id, id) });
}

export async function archiveHabit(id: string) {
  await db.update(localHabit).set({ isDeleted: true, isSynced: false }).where(eq(localHabit.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_habit', entityId: id, action: 'update', payload: JSON.stringify({ updatedAt: Date.now() }) });
}

export async function unarchiveHabit(id: string) {
  await db.update(localHabit).set({ isDeleted: false, isSynced: false }).where(eq(localHabit.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_habit', entityId: id, action: 'update', payload: JSON.stringify({ updatedAt: Date.now() }) });
}

export async function deleteHabit(id: string) {
  await db.delete(localHabit).where(eq(localHabit.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_habit', entityId: id, action: 'delete', payload: JSON.stringify({ updatedAt: Date.now() }) });
}

export async function updateHabit(id: string, data: Record<string, any>) {
  await db.update(localHabit).set({ ...data, isSynced: false }).where(eq(localHabit.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_habit', entityId: id, action: 'update', payload: JSON.stringify({ ...data, updatedAt: Date.now() }) });
}

async function recalcLocalStreak(habitId: string) {
  const logs = await getCompletionLogs(habitId);
  const sorted = logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const computation = computeStreak(sorted.map(l => new Date(l.date)), today);
  const existing = await db.query.localStreak.findFirst({ where: eq(localStreak.habitId, habitId) });
  const previousBest = existing?.bestStreak ?? 0;
  const bestStreak = computation ? Math.max(previousBest, computation.streakLength) : previousBest;
  const currentStreak = computation && computation.isAlive ? computation.streakLength : 0;
  const lastCompletedDate = computation ? computation.mostRecentDate.toISOString().split('T')[0] : null;

  if (existing) {
    await db.update(localStreak).set({ currentStreak, bestStreak, lastCompletedDate }).where(eq(localStreak.habitId, habitId));
  } else {
    await db.insert(localStreak).values({ id: createId(), habitId, currentStreak, bestStreak, lastCompletedDate });
  }
}