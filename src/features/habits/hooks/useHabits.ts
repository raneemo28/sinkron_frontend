import { useState, useEffect, useCallback } from 'react';
import { getHabits, completeHabit } from '../../../db/repositories/habitRepository';
import { localHabit } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export type Habit = typeof localHabit.$inferSelect & { currentStreak?: number };

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHabits();
      const habitsWithStreaks = await Promise.all(
        data.map(async (h: any) => {
          const streak = await getStreakForHabit(h.id);
          return { ...h, currentStreak: streak?.currentStreak ?? 0 };
        })
      );
      setHabits(habitsWithStreaks);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Failed to load habits'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { habits, loading, error, refetch: fetch };
}

export async function completeHabitAction(habitId: string): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  await completeHabit(habitId, today);
}

async function getStreakForHabit(habitId: string) {
  const { getStreak } = await import('../../../db/repositories/habitRepository');
  return getStreak(habitId);
}
