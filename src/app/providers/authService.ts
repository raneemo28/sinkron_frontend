import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getLocales } from 'expo-localization';
import { db } from '../../db/client';
import { localSession, localUser, localCategory, localHabit, localCommitment, localCompletionLog, localStreak, localBadge, localUserBadge, localConversation, localMessage, localEntryAnalysis, syncQueue } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { devicesApi } from '../../api/devices.api';
import { usersApi } from '../../api/users.api';
import { authApi } from '../../api/auth.api';
import { syncBadgesFromBackend } from '../../db/repositories/badgeRepository';
import { generateUuid } from '../../utils/uuid';
import { clearAllLocalData as clearDb } from '../../db/utils/clearLocalData';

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
    }
    await SecureStore.setItemAsync('user_id', userData.id);

    await ensureLocalUser(userData.id, userData.email, userData.name);

    return { user: { id: userData.id, email: userData.email, name: userData.name }, consentGiven: await loadConsentStatus() };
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
    }
    await SecureStore.setItemAsync('user_id', userId);
  }

  const consentGiven = await loadConsentStatus();
  const user = userId ? { id: userId, email: data.user.email, name: data.user.name } : null;

  if (userId) {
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
