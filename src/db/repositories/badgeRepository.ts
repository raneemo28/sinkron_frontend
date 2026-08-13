import { db } from '../client';
import { localBadge, localUserBadge, localCompletionLog, localConversation, localEntryAnalysis, localStreak, globalStreak } from '../schema';
import { eq, and } from 'drizzle-orm';
import { createId } from '../utils/id';
import { badgesApi, type BadgeDefinition } from '../../api/badges.api';

export async function getAllBadges() {
  return db.query.localBadge.findMany();
}

export async function getUserBadges(userId: string) {
  return db.query.localUserBadge.findMany({ where: eq(localUserBadge.userId, userId) });
}

export async function unlockBadge(userId: string, badgeId: string) {
  const existing = await db.query.localUserBadge.findFirst({ where: and(eq(localUserBadge.userId, userId), eq(localUserBadge.badgeId, badgeId)) });
  if (existing) return existing;
  const id = createId();
  await db.insert(localUserBadge).values({ id, userId, badgeId });
  return { id, userId, badgeId };
}

export async function syncBadgesFromBackend() {
  const { data } = await badgesApi.list();
  const remoteBadges: BadgeDefinition[] = data;

  const localBadges = await getAllBadges();
  const localIds = new Set(localBadges.map((b: any) => b.id));

  for (const badge of remoteBadges) {
    if (!localIds.has(badge.id)) {
      await db.insert(localBadge).values({
        id: badge.id,
        name: badge.name,
        description: badge.description ?? null,
        icon: badge.icon ?? null,
        criteria: badge.criteria ?? null,
      });
    }
  }
}

export async function checkAndUnlockBadges(userId: string) {
  const allBadges = await getAllBadges();
  const userBadges = await getUserBadges(userId);
  const unlockedIds = new Set(userBadges.map((b: any) => b.badgeId));

  const completionCount = await db.query.localCompletionLog.findMany();
  const conversationCount = await db.query.localConversation.findMany();
  const entryCount = await db.query.localEntryAnalysis.findMany();
  const streaks = await db.query.localStreak.findMany();
  const globalStreakData = await db.query.globalStreak.findFirst({ where: eq(globalStreak.userId, userId) });

  const newUnlocks: string[] = [];

  for (const badge of allBadges) {
    if (unlockedIds.has(badge.id)) continue;
    let criteriaMet = false;

    switch (badge.criteria) {
      case 'complete_1_habit':
        criteriaMet = completionCount.length >= 1;
        break;
      case 'streak_7':
        criteriaMet = streaks.some((s: any) => s.currentStreak >= 7) || (globalStreakData?.currentStreak ?? 0) >= 7;
        break;
      case 'streak_30':
        criteriaMet = streaks.some((s: any) => s.bestStreak >= 30) || (globalStreakData?.bestStreak ?? 0) >= 30;
        break;
      case 'conversations_10':
        criteriaMet = conversationCount.length >= 10;
        break;
      case 'first_commitment':
        criteriaMet = true;
        break;
      case 'entries_5':
        criteriaMet = entryCount.length >= 5;
        break;
      default:
        break;
    }

    if (criteriaMet) {
      await unlockBadge(userId, badge.id);
      newUnlocks.push(badge.id);
    }
  }

  return newUnlocks;
}
