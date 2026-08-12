import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { colors, spacing, typography, getHabitColor, radii } from '../../design-system/tokens';
import { getHabits, getCompletionLogs, getStreak } from '../../db/repositories/habitRepository';
import { RingProgress } from '../../design-system/RingProgress';
import { useTranslation } from 'react-i18next';
import type { Habit } from '../../features/habits/hooks/useHabits';
import { getExpectedOccurrences, getRangeLabel, isInRange } from './DashboardRings.utils';

type Range = 'daily' | 'weekly' | 'monthly' | 'quarterly';

interface StreakData {
  currentStreak: number;
  bestStreak: number;
}

export default function DashboardRings({ navigation }: { navigation: { navigate: (screen: string, params?: object) => void } }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Record<string, { date: string; completedAt?: Date }[]>>({});
  const [streaks, setStreaks] = useState<Record<string, StreakData>>({});
  const [range, setRange] = useState<Range>('weekly');
  const { t } = useTranslation();

  useEffect(() => {
    loadData();
  }, [range]);

  async function loadData() {
    const data = await getHabits();
    setHabits(data);
    const logMap: Record<string, { date: string; completedAt?: Date }[]> = {};
    const streakMap: Record<string, StreakData> = {};
    for (const h of data) {
      logMap[h.id] = await getCompletionLogs(h.id);
      const s = await getStreak(h.id);
      streakMap[h.id] = { currentStreak: s?.currentStreak ?? 0, bestStreak: s?.bestStreak ?? 0 };
    }
    setLogs(logMap);
    setStreaks(streakMap);
  }

  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const h of habits) {
      const habitLogs = logs[h.id] ?? [];
      const expected = getExpectedOccurrences(range, h.frequency);
      const completed = habitLogs.filter((l) => isInRange(l.date, range)).length;
      map[h.id] = expected > 0 ? Math.min(completed / expected, 1) : 0;
    }
    return map;
  }, [habits, logs, range]);

  const overall = useMemo(() => {
    if (habits.length === 0) return 0;
    const totalExpected = habits.reduce((sum, h) => sum + getExpectedOccurrences(range, h.frequency), 0);
    const totalCompleted = habits.reduce((sum, h) => {
      const habitLogs = logs[h.id] ?? [];
      return sum + habitLogs.filter((l) => isInRange(l.date, range)).length;
    }, 0);
    return totalExpected > 0 ? Math.min(totalCompleted / totalExpected, 1) : 0;
  }, [habits, logs, range]);

  const overallCompleted = useMemo(() => {
    return habits.reduce((sum, h) => {
      const habitLogs = logs[h.id] ?? [];
      return sum + habitLogs.filter((l) => isInRange(l.date, range)).length;
    }, 0);
  }, [habits, logs, range]);

  const overallExpected = useMemo(() => {
    return habits.reduce((sum, h) => sum + getExpectedOccurrences(range, h.frequency), 0);
  }, [habits, range]);

  const currentStreakSum = Object.values(streaks).reduce((a, b) => a + b.currentStreak, 0);
  const bestStreakMax = Object.values(streaks).reduce((max, s) => Math.max(max, s.bestStreak), 0);

  const ranges: Range[] = ['daily', 'weekly', 'monthly', 'quarterly'];

  const rangeLabelMap: Record<Range, string> = {
    daily: t('dashboard.day'),
    weekly: t('dashboard.week'),
    monthly: t('dashboard.month'),
    quarterly: t('dashboard.quarter'),
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t('dashboard.dashboard')}</Text>
        <Text style={styles.headerSubtitle}>{t('dashboard.insightsSubtitle', 'Track your progress and stay consistent')}</Text>
      </View>

      <View style={styles.segmentRow}>
        {ranges.map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.segmentBtn, range === r && styles.segmentBtnActive]}
            onPress={() => setRange(r)}
          >
            <Text style={[styles.segmentText, range === r && styles.segmentTextActive]}>
              {t(`dashboard.${r}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.ringCard}>
        <RingProgress progress={overall} size={160} />
        <Text style={styles.completionSubtitle}>
          {t('dashboard.ofDays', { completed: Math.round(overallCompleted), total: Math.round(overallExpected) })}
        </Text>
      </View>

      <View style={styles.streakStatsRow}>
        <View style={styles.streakStatCard}>
          <Text style={styles.streakStatValue}>{currentStreakSum}</Text>
          <Text style={styles.streakStatLabel}>{t('dashboard.streak')}</Text>
        </View>
        <View style={styles.streakStatCard}>
          <Text style={styles.streakStatValue}>{bestStreakMax}</Text>
          <Text style={styles.streakStatLabel}>{t('dashboard.bestStreak')}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>{t('dashboard.perHabit')}</Text>
      {habits.map((item) => {
        const pct = Math.round((progressMap[item.id] ?? 0) * 100);
        const color = getHabitColor(item.id);
        return (
          <View key={item.id} style={styles.habitRow}>
            <View style={[styles.colorDot, { backgroundColor: color }]} />
              <View style={styles.habitInfoBlock}>
                <Text style={styles.habitName}>{item.title}</Text>
                <Text style={styles.habitLogsText}>
                  {(logs[item.id]?.filter((l) => isInRange(l.date, range)).length ?? 0)} {rangeLabelMap[range]}{range !== 'daily' ? 's' : ''}
                </Text>
              </View>
            <View style={styles.progressContainer}>
              <View style={styles.miniBarBg}>
                <View style={[styles.miniBarFill, { width: `${pct}%`, backgroundColor: color }]} />
              </View>
              <Text style={[styles.habitPct, { color }]}>{pct}%</Text>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topHeader: { padding: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  segmentRow: { flexDirection: 'row', padding: spacing.xs, marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.border, borderRadius: 8 },
  segmentBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: 6 },
  segmentBtnActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 13, color: colors.textSecondary, fontWeight: 'bold' },
  segmentTextActive: { color: colors.textPrimary },
  ringCard: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, padding: spacing.lg, borderRadius: radii.lg, alignItems: 'center', borderWidth: 1, borderColor: colors.borderLight },
  completionSubtitle: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md, lineHeight: 18 },
  streakStatsRow: { flexDirection: 'row', gap: spacing.md, marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  streakStatCard: { flex: 1, backgroundColor: colors.surface, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  streakStatValue: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary },
  streakStatLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginHorizontal: spacing.lg, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
  habitRow: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderLight, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  habitInfoBlock: { flex: 1 },
  habitName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  habitLogsText: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  miniBarBg: { width: 80, height: 6, borderRadius: 3, backgroundColor: colors.border },
  miniBarFill: { height: 6, borderRadius: 3 },
  habitPct: { fontSize: 13, fontWeight: 'bold', width: 40, textAlign: 'right' },
});
