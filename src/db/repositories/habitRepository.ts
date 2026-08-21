import { db } from '../client';
import { localCompletionLog, localHabit, localStreak, globalStreak, localSession, syncQueue } from '../schema';
import { eq, inArray, sql, and } from 'drizzle-orm';
import { createId } from '../utils/id';
import { computeStreak } from '../../utils/streakCalculator';
import { generateUuid } from '../../utils/uuid';
import { cancelDaily6PmReminder } from '../../notifications';

export async function createHabit(data: {
  title: string;
  frequency?: string;
  planType: string;
  categoryId?: string;
  coreValue?: string;
  scheduledTime?: string;
  duration?: string;
  intensity?: number;
  daysOfWeek?: string;
}) {
  const habit = {
    id: createId(),
    title: data.title,
    frequency: data.frequency ?? 'daily',
    planType: data.planType,
    categoryId: data.categoryId,
    coreValue: data.coreValue,
    scheduledTime: data.scheduledTime,
    duration: data.duration,
    isArchived: false,
    isDeleted: false,
    isSynced: false,
    createdAt: new Date(),
  };
  await db.insert(localHabit).values(habit);

  const apiPayload: Record<string, any> = {
    categoryId: data.categoryId,
    title: data.title,
    coreValue: data.coreValue,
    planType: data.planType,
    scheduledTime: data.scheduledTime,
    duration: data.duration ? Number(data.duration) : undefined,
    intensity: data.intensity,
    daysOfWeek: data.daysOfWeek,
  };

  await db.insert(syncQueue).values({
    id: createId(),
    entityType: 'local_habit',
    entityId: habit.id,
    action: 'create',
    payload: JSON.stringify(apiPayload),
  });
  return habit;
}

export async function completeHabit(habitId: string, date: string) {
  const log = { id: createId(), habitId, date, completedAt: new Date(), isSynced: false };
  await db.insert(localCompletionLog).values(log);
  
  await recalcLocalStreak(habitId);
  
  const session = await db.query.localSession.findFirst();
  if (session?.userId) {
    await recalcGlobalStreak(session.userId);
  }
  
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

export async function getCompletionLogsForHabits(habitIds: string[]) {
  if (!habitIds.length) return {};
  const logs = await db.query.localCompletionLog.findMany({ where: (t: any) => sql`${t.habitId} IN ${habitIds}` });
  return logs.reduce((acc: Record<string, typeof logs>, log: any) => {
    if (!acc[log.habitId]) acc[log.habitId] = [];
    acc[log.habitId].push(log);
    return acc;
  }, {} as Record<string, any[]>);
}

export async function getStreak(habitId: string) {
  return db.query.localStreak.findFirst({ where: eq(localStreak.habitId, habitId) });
}

export async function getStreaksForHabits(habitIds: string[]) {
  if (!habitIds.length) return {};
  const streaks = await db.query.localStreak.findMany({ where: (t: any) => sql`${t.habitId} IN ${habitIds}` });
  return streaks.reduce((acc: Record<string, any>, streak: any) => {
    acc[streak.habitId] = streak;
    return acc;
  }, {} as Record<string, any>);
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
  const sorted = logs.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const computation = computeStreak(sorted.map((l: any) => new Date(l.date)), today);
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

async function recalcGlobalStreak(userId: string) {
  const habits = await db.query.localHabit.findMany();
  if (!habits.length) return;
  
  const habitIds = habits.map((h: any) => h.id);
  const logs = await db.query.localCompletionLog.findMany({ where: inArray(localCompletionLog.habitId, habitIds) });
  
  const dateSet = new Set<string>(logs.map((l: any) => l.date));
  const sortedDates: string[] = Array.from(dateSet).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const computation = computeStreak(sortedDates.map((d) => new Date(d)), today);
  const existing = await db.query.globalStreak.findFirst({ where: eq(globalStreak.userId, userId) });
  const previousBest = existing?.bestStreak ?? 0;
  const bestStreak = computation ? Math.max(previousBest, computation.streakLength) : previousBest;
  const currentStreak = computation && computation.isAlive ? computation.streakLength : 0;
  const lastCompletedDate = computation ? computation.mostRecentDate.toISOString().split('T')[0] : null;

  if (existing) {
    await db.update(globalStreak).set({ currentStreak, bestStreak, lastCompletedDate }).where(eq(globalStreak.userId, userId));
  } else {
    await db.insert(globalStreak).values({ id: createId(), userId, currentStreak, bestStreak, lastCompletedDate });
  }
}

export async function upsertHabitFromBackend(data: {
  id: string;
  categoryId: string;
  title: string;
  coreValue?: string;
  planType?: string;
  intensity?: number;
  duration?: string;
  daysOfWeek?: string;
  scheduledTime?: string;
  isArchived?: boolean;
}) {
  const existing = await db.query.localHabit.findFirst({ where: eq(localHabit.serverId, data.id) });
  const values = {
    title: data.title,
    categoryId: data.categoryId,
    coreValue: data.coreValue ?? null,
    planType: data.planType ?? 'CONSISTENT',
    intensity: data.intensity ?? 1,
    duration: data.duration ?? '60',
    daysOfWeek: data.daysOfWeek ?? 'MON,TUE,WED,THU,FRI,SAT,SUN',
    scheduledTime: data.scheduledTime ?? '09:00',
    isArchived: data.isArchived ?? false,
    isSynced: true,
  };
  if (existing) {
    await db.update(localHabit).set(values).where(eq(localHabit.id, existing.id));
  } else {
    await db.insert(localHabit).values({ id: createId(), ...values, isDeleted: false, createdAt: new Date() });
  }
}

export async function upsertCompletionLogFromBackend(data: { id: string; habitId: string; date: string; completedAt: string }) {
  const existing = await db.query.localCompletionLog.findFirst({
    where: and(eq(localCompletionLog.habitId, data.habitId), eq(localCompletionLog.date, data.date)),
  });
  if (existing) {
    await db.update(localCompletionLog).set({ completedAt: new Date(data.completedAt), isSynced: true }).where(eq(localCompletionLog.id, existing.id));
  } else {
    await db.insert(localCompletionLog).values({ id: createId(), habitId: data.habitId, date: data.date, completedAt: new Date(data.completedAt), isSynced: true });
  }
}

export async function recalcAllStreaksFromCompletions(userId: string) {
  await db.delete(localStreak);
  await db.delete(globalStreak).where(eq(globalStreak.userId, userId));

  const logs = await db.query.localCompletionLog.findMany();
  const byHabit = new Map<string, { date: Date; habitId: string }[]>();
  for (const log of logs) {
    const arr = byHabit.get(log.habitId) ?? [];
    arr.push({ date: new Date(log.date), habitId: log.habitId });
    byHabit.set(log.habitId, arr);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const [habitId, dates] of byHabit) {
    const sorted = dates.sort((a, b) => b.date.getTime() - a.date.getTime());
    const computation = computeStreak(sorted.map((d) => d.date), today);
    const currentStreak = computation ? computation.streakLength : 0;
    const bestStreak = currentStreak;
    const lastCompletedDate = computation ? computation.mostRecentDate.toISOString().split('T')[0] : null;
    await db.insert(localStreak).values({ id: createId(), habitId, currentStreak, bestStreak, lastCompletedDate });
  }

  const allDates = logs.map((l: any) => new Date(l.date));
  const globalComputation = computeStreak(allDates, today);
  const currentGlobal = globalComputation ? globalComputation.streakLength : 0;
  const bestGlobal = currentGlobal;
  const lastGlobal = globalComputation ? globalComputation.mostRecentDate.toISOString().split('T')[0] : null;
  await db.insert(globalStreak).values({ id: generateUuid(), userId, currentStreak: currentGlobal, bestStreak: bestGlobal, lastCompletedDate: lastGlobal });
}
