export const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const STREAK_GRACE_DAYS = 3;

export interface StreakComputation {
  streakLength: number;
  isAlive: boolean;
  mostRecentDate: Date;
}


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
