import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getLocales } from 'expo-localization';
import { db } from '../../db/client';
import { localSession, localUser, localCategory, localHabit, localCommitment, localCompletionLog, localStreak, globalStreak, localBadge, localUserBadge, localConversation, localMessage, localEntryAnalysis, syncQueue } from '../../db/schema';
import { eq, and } from 'drizzle-orm';
import { devicesApi } from '../../api/devices.api';
import { usersApi } from '../../api/users.api';
import { authApi } from '../../api/auth.api';
import { syncBadgesFromBackend } from '../../db/repositories/badgeRepository';
import { mapBackendCommitmentToLocal } from '../../sync/syncQueueHandlers';
import { generateUuid } from '../../utils/uuid';
import { clearAllLocalData as clearDb } from '../../db/utils/clearLocalData';
import { categoriesApi } from '../../api/categories.api';
import { habitsApi } from '../../api/habits.api';
import { commitmentsApi } from '../../api/commitments.api';
import { computeStreak } from '../../utils/streakCalculator';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

interface AuthState {
  user: { id: string; email: string; name?: string; avatarUrl?: string } | null;
  consentGiven: boolean;
}

async function ensureLocalUser(userId: string, email: string, name?: string) {
  const existing = await db.query.localUser.findFirst({ where: eq(localUser.id, userId) });
  if (existing) return existing;

  const byEmail = await db.query.localUser.findFirst({ where: eq(localUser.email, email) });
  if (byEmail) return byEmail;

  await db.insert(localUser).values({ id: userId, email, name });
}

export async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync('device_id');
  if (!id) {
    id = generateUuid();
    await SecureStore.setItemAsync('device_id', id);
  }
  return id;
}

export async function loadConsentStatus(): Promise<boolean> {
  const consent = await SecureStore.getItemAsync('consent_given');
  return consent === 'true';
}

async function upsertCategory(data: { id: string; name: string; description?: string | null }) {
  const existing = await db.query.localCategory.findFirst({ where: eq(localCategory.serverId, data.id) });
  if (existing) {
    await db.update(localCategory).set({ name: data.name, description: data.description ?? existing.description, isSynced: true }).where(eq(localCategory.id, existing.id));
  } else {
    await db.insert(localCategory).values({ id: generateUuid(), name: data.name, description: data.description ?? null, serverId: data.id, isSynced: true });
  }
}

async function upsertHabit(data: {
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
    await db.insert(localHabit).values({ id: generateUuid(), ...values, isDeleted: false, createdAt: new Date() });
  }
}

async function upsertCommitment(data: {
  id: string;
  habitId?: string;
  title: string;
  startTime: string;
  endTime: string;
  daysOfWeek: string;
  intensity?: number;
}) {
  const existing = await db.query.localCommitment.findFirst({ where: eq(localCommitment.serverId, data.id) });
  const values = {
    habitId: data.habitId ?? null,
    title: data.title,
    startTime: data.startTime,
    endTime: data.endTime,
    daysOfWeek: data.daysOfWeek,
    intensity: data.intensity ?? 1,
    isSynced: true,
  };
  if (existing) {
    await db.update(localCommitment).set(values).where(eq(localCommitment.id, existing.id));
  } else {
    await db.insert(localCommitment).values({ id: generateUuid(), ...values, createdAt: new Date() });
  }
}

async function upsertCompletionLog(data: { id: string; habitId: string; date: string; completedAt: string }) {
  const existing = await db.query.localCompletionLog.findFirst({
    where: and(eq(localCompletionLog.habitId, data.habitId), eq(localCompletionLog.date, data.date)),
  });
  if (existing) {
    await db.update(localCompletionLog).set({ completedAt: new Date(data.completedAt), isSynced: true }).where(eq(localCompletionLog.id, existing.id));
  } else {
    await db.insert(localCompletionLog).values({ id: generateUuid(), habitId: data.habitId, date: data.date, completedAt: new Date(data.completedAt), isSynced: true });
  }
}

async function recalcAllStreaksFromCompletions(userId: string) {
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
    await db.insert(localStreak).values({ id: generateUuid(), habitId, currentStreak, bestStreak, lastCompletedDate });
  }

  const allDates = logs.map((l: any) => new Date(l.date));
  const globalComputation = computeStreak(allDates, today);
  const currentGlobal = globalComputation ? globalComputation.streakLength : 0;
  const bestGlobal = currentGlobal;
  const lastGlobal = globalComputation ? globalComputation.mostRecentDate.toISOString().split('T')[0] : null;
  await db.insert(globalStreak).values({ id: generateUuid(), userId, currentStreak: currentGlobal, bestStreak: bestGlobal, lastCompletedDate: lastGlobal });
}

export async function pullUserDataFromBackend(userId: string): Promise<void> {
  const [catsRes, habitsRes, commitsRes] = await Promise.all([
    categoriesApi.list().catch(() => ({ data: [] })),
    habitsApi.list().catch(() => ({ data: [] })),
    commitmentsApi.list().catch(() => ({ data: [] })),
  ]);

  for (const cat of (catsRes.data ?? [])) {
    await upsertCategory(cat);
  }

  for (const habit of (habitsRes.data ?? [])) {
    await upsertHabit(habit);
  }

  for (const c of (commitsRes.data ?? [])) {
    const localCommitment = mapBackendCommitmentToLocal(c);
    if (localCommitment.title && localCommitment.startTime && localCommitment.endTime && localCommitment.daysOfWeek) {
      await upsertCommitment(localCommitment as any);
    }
  }

  const to = new Date().toISOString().split('T')[0];
  const from = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const { data: completions } = await habitsApi.getCompletions(from, to).catch(() => ({ data: [] }));
  for (const log of (completions ?? [])) {
    await upsertCompletionLog(log);
  }

  await db.delete(syncQueue);
  await recalcAllStreaksFromCompletions(userId);
}

export async function checkSession(): Promise<AuthState | null> {
  const session = await db.query.localSession.findFirst();
  if (!session?.accessToken) return null;

  try {
    const { data } = await usersApi.getProfile();
    const userData = data?.user;
    if (!userData?.id) return null;

    const previousUserId = await SecureStore.getItemAsync('user_id');
    if (previousUserId && previousUserId !== userData.id) {
      await SecureStore.deleteItemAsync('consent_given');
      await clearDb();
    }
    await SecureStore.setItemAsync('user_id', userData.id);

    await ensureLocalUser(userData.id, userData.email, userData.name);

    const state: AuthState = { user: { id: userData.id, email: userData.email, name: userData.name }, consentGiven: await loadConsentStatus() };
    await pullUserDataFromBackend(userData.id);
    return state;
  } catch {
    return null;
  }
}

export async function storeSession(data: LoginResponse): Promise<AuthState> {
  await SecureStore.setItemAsync('access_token', data.accessToken);
  await SecureStore.setItemAsync('refresh_token', data.refreshToken);

  const userId = data?.user?.id;

  if (userId) {
    try {
      await db.insert(localSession).values({
        id: generateUuid(),
        userId,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
    } catch (e) {
      console.error('Failed to store session in DB:', e);
    }

    await ensureLocalUser(userId, data.user.email, data.user.name);

    const previousUserId = await SecureStore.getItemAsync('user_id');

    if (previousUserId && previousUserId !== userId) {
      await SecureStore.deleteItemAsync('consent_given');
      await clearDb();
    }
    await SecureStore.setItemAsync('user_id', userId);
  }

  const consentGiven = await loadConsentStatus();
  const user = userId ? { id: userId, email: data.user.email, name: data.user.name } : null;

  if (userId) {
    await pullUserDataFromBackend(userId);
    syncBadgesFromBackend().catch((e) => {
      console.error('Background badge sync failed:', e);
    });
  }

  return { user, consentGiven };
}

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync('access_token');
  await SecureStore.deleteItemAsync('refresh_token');
  await SecureStore.deleteItemAsync('consent_given');
  await SecureStore.deleteItemAsync('user_id');
  try {
    await db.delete(localSession);
  } catch (e) {
    console.error('Failed to delete session:', e);
  }
}

export async function clearAllLocalData(): Promise<void> {
  await clearDb();
}

export async function giveConsent(): Promise<void> {
  await usersApi.consent();
  await SecureStore.setItemAsync('consent_given', 'true');
}

export async function registerDeviceToken(token: string): Promise<void> {
  try {
    await devicesApi.registerToken({ deviceId: await getDeviceId(), pushToken: token, platform: Platform.OS.toUpperCase() });
  } catch (e) {
    console.error('Failed to register device token:', e);
  }
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const timezone = (getLocales()[0] as { timeZone?: string } | undefined)?.timeZone || 'UTC';
  const response = await authApi.login({ email, password, deviceId: await getDeviceId(), platform: Platform.OS.toUpperCase() });
  return response.data;
}

export async function register(email: string, password: string, timezone: string): Promise<{ message: string; userId: string }> {
  const response = await authApi.register({ email, password, timezone });
  return response.data;
}

export async function verifyEmail(token: string): Promise<void> {
  await authApi.verifyEmail(token);
}

export async function googleLogin(idToken: string): Promise<LoginResponse> {
  const response = await authApi.google(idToken);
  return response.data;
}