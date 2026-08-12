export const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const STREAK_GRACE_DAYS = 3;

export interface StreakComputation {
  streakLength: number;
  isAlive: boolean;
  mostRecentDate: Date;
}

/**
 * Computes streak length and liveness.
 *
 * Streak length = number of most-recent consecutive completion days.
 * A streak is "alive" if the most recent completion is within the grace period
 * (<= STREAK_GRACE_DAYS missed days). The streak resets on the 4th missed day.
 */
export function computeStreak(
  datesDesc: Date[],
  today: Date,
): StreakComputation | null {
  if (datesDesc.length === 0) return null;

  let streakLength = 1;
  for (let i = 0; i < datesDesc.length - 1; i++) {
    const diffDays = Math.round(
      (datesDesc[i].getTime() - datesDesc[i + 1].getTime()) / MS_PER_DAY,
    );
    if (diffDays === 1) {
      streakLength++;
    } else {
      break;
    }
  }

  const mostRecentDate = datesDesc[0];
  const daysSinceLastCompletion = Math.round(
    (today.getTime() - mostRecentDate.getTime()) / MS_PER_DAY,
  );
  const isAlive = daysSinceLastCompletion <= STREAK_GRACE_DAYS;

  return { streakLength, isAlive, mostRecentDate };
}
