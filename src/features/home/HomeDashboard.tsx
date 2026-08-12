import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, typography, getHabitColor, radii } from '../../design-system/tokens';
import { useHabits, completeHabitAction } from '../habits/hooks/useHabits';
import { FlameStreak } from '../../design-system/FlameStreak';
import { RingProgress } from '../../design-system/RingProgress';
import { getCompletionLogs, getStreak } from '../../db/repositories/habitRepository';
import { getExpectedOccurrences, isInRange } from '../../features/insights/DashboardRings.utils';
import { useTranslation } from 'react-i18next';
import type { Habit } from '../habits/hooks/useHabits';

type Range = 'daily' | 'weekly' | 'monthly' | 'quarterly';

type HomeDashboardNavigation = { navigate: (screen: string, params?: object) => void };

export default function HomeDashboard({ navigation }: { navigation: HomeDashboardNavigation }) {
  const insets = useSafeAreaInsets();
  const { habits, loading } = useHabits();
  const [todayLogs, setTodayLogs] = useState<Set<string>>(new Set());
  const [range, setRange] = useState<Range>('daily');
  const [logsMap, setLogsMap] = useState<Record<string, { date: string; completedAt?: Date }[]>>({});
  const [streaksMap, setStreaksMap] = useState<Record<string, { currentStreak: number; bestStreak: number }>>({});
  const { t, i18n } = useTranslation();

  useEffect(() => {
    loadLogs();
    loadStreaks();
  }, [habits]);

  async function loadLogs() {
    const map: Record<string, { date: string; completedAt?: Date }[]> = {};
    for (const h of habits) {
      map[h.id] = await getCompletionLogs(h.id);
    }
    setLogsMap(map);
    const today = new Date().toISOString().split('T')[0];
    const completedToday = new Set<string>();
    for (const h of habits) {
      const logs = map[h.id] ?? [];
      if (logs.some((l) => l.date === today || l.completedAt?.toISOString().startsWith(today))) {
        completedToday.add(h.id);
      }
    }
    setTodayLogs(completedToday);
  }

  async function loadStreaks() {
    const streakMap: Record<string, { currentStreak: number; bestStreak: number }> = {};
    for (const h of habits) {
      const streak = await getStreak(h.id);
      streakMap[h.id] = { currentStreak: streak?.currentStreak ?? 0, bestStreak: streak?.bestStreak ?? 0 };
    }
    setStreaksMap(streakMap);
  }

  const handleComplete = async (habitId: string) => {
    await completeHabitAction(habitId);
    setTodayLogs((prev) => new Set(prev).add(habitId));
  };

  const completedToday = habits.filter((h) => todayLogs.has(h.id)).length;

  const progressStats = useMemo(() => {
    const totalExpected = habits.reduce((sum, h) => sum + getExpectedOccurrences(range, h.frequency), 0);
    const totalCompleted = habits.reduce((sum, h) => {
      const habitLogs = logsMap[h.id] ?? [];
      return sum + habitLogs.filter((l) => isInRange(l.date, range)).length;
    }, 0);
    const overall = totalExpected > 0 ? Math.min(totalCompleted / totalExpected, 1) : 0;
    const currentStreakSum = Object.values(streaksMap).reduce((a, b) => a + b.currentStreak, 0);
    const bestStreakMax = Object.values(streaksMap).reduce((max, s) => Math.max(max, s.bestStreak), 0);
    return { totalExpected: Math.round(totalExpected), totalCompleted, overall, currentStreakSum, bestStreakMax };
  }, [habits, logsMap, streaksMap, range]);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.header}>{t('dashboard.dashboard')}</Text>
        <Text style={styles.empty}>{t('common.loading')}</Text>
      </View>
    );
  }

  const ranges: Range[] = ['daily', 'weekly', 'monthly', 'quarterly'];
  const isAr = i18n.language === 'ar';

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.header}>{isAr ? 'العادات اليومية' : 'Habits'}</Text>
          <Text style={styles.headerSubtitle}>
            {isAr ? 'تتبع إنجازاتك واكتسب الزخم' : 'Track daily completions and build momentum'}
          </Text>
        </View>
        <FlameStreak count={completedToday} label={t('habits.completed')} />
      </View>

      <View style={styles.periodRow}>
        {ranges.map((p) => (
          <TouchableOpacity
            key={p}
            onPress={() => setRange(p)}
            style={[styles.periodBtn, range === p && styles.periodBtnActive]}
          >
            <Text style={[styles.periodText, range === p && styles.periodTextActive]}>
              {t(`dashboard.${p}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.chartCard}>
        <View style={styles.chartLeft}>
          <RingProgress progress={progressStats.overall} size={120} strokeWidth={10} />
          <Text style={styles.chartSubtitle}>
            {t('dashboard.ofDays', { completed: progressStats.totalCompleted, total: progressStats.totalExpected })}
          </Text>
        </View>
        <View style={styles.chartRight}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{progressStats.currentStreakSum}</Text>
            <Text style={styles.statLabel}>{t('dashboard.streak')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{progressStats.bestStreakMax}</Text>
            <Text style={styles.statLabel}>{t('dashboard.bestStreak')}</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={habits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }: { item: Habit }) => {
          const isCompleted = todayLogs.has(item.id);
          const streak = item.currentStreak || 0;
          const color = getHabitColor(item.id);
          const categoryName = 'General';
          const habitLogs = logsMap[item.id] ?? [];
          const expected = getExpectedOccurrences(range, item.frequency);
          const completed = habitLogs.filter((l) => isInRange(l.date, range)).length;
          const pct = expected > 0 ? Math.min(completed / expected, 1) : 0;

          return (
            <View style={styles.habitCard}>
              <View style={[styles.colorBar, { backgroundColor: color }]} />
              <View style={styles.habitBody}>
                <View style={styles.habitMain}>
                  <TouchableOpacity
                    style={[styles.checkbox, isCompleted && { backgroundColor: color, borderColor: color }]}
                    onPress={() => !isCompleted && handleComplete(item.id)}
                    disabled={isCompleted}
                  >
                    {isCompleted ? (
                      <Ionicons name="checkmark" size={18} color={colors.textInverse} />
                    ) : (
                      <View style={[styles.checkboxInner, { borderColor: color }]} />
                    )}
                  </TouchableOpacity>
                  <View style={styles.habitInfo}>
                    <Text style={[styles.habitTitle, isCompleted && styles.habitTitleCompleted]}>
                      {item.title}
                    </Text>
                    <View style={styles.streakRow}>
                      <Ionicons name="flame" size={14} color={colors.accentOrange} />
                      <Text style={styles.streakText}>
                        {streak} {isAr ? 'يوم متتالي' : 'days streak'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => navigation.navigate('EditHabit', { habitId: item.id })}
                  >
                    <Ionicons name="pencil-outline" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                <View style={styles.habitMeta}>
                  <Text style={styles.metaText}>{categoryName}</Text>
                  <Text style={styles.metaText}>{item.scheduledTime} • {item.duration}m</Text>
                  <Text style={[styles.planType, { color }]}>{item.planType}</Text>
                </View>
                <View style={styles.miniProgressRow}>
                  <View style={styles.miniBarBg}>
                    <View style={[styles.miniBarFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
                  </View>
                  <Text style={[styles.miniPct, { color }]}>{Math.round(pct * 100)}%</Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {isAr ? 'لا توجد عادات حالياً. اضغط + لإضافة عادة جديدة.' : 'No habits active yet. Tap + to create one.'}
            </Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('Journal', { screen: 'SocraticLoopScreen', params: { type: 'socratic_questioning' } })}>
        <Ionicons name="add" size={28} color={colors.textInverse} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  header: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  periodRow: { flexDirection: 'row', marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.border, borderRadius: 8, padding: 2 },
  periodBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: 6 },
  periodBtnActive: { backgroundColor: colors.surface, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  periodText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600', textTransform: 'capitalize' },
  periodTextActive: { color: colors.textPrimary, fontWeight: '700' },
  chartCard: { flexDirection: 'row', marginHorizontal: spacing.lg, marginBottom: spacing.lg, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'space-between' },
  chartLeft: { alignItems: 'center' },
  chartSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: spacing.sm, textAlign: 'center' },
  chartRight: { flexDirection: 'row', gap: spacing.md },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  habitCard: { backgroundColor: colors.surface, borderRadius: radii.lg, marginBottom: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight },
  colorBar: { height: 4, width: '100%' },
  habitBody: { padding: spacing.md },
  habitMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  checkbox: { width: 32, height: 32, borderRadius: radii.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.borderLight },
  checkboxInner: { width: 12, height: 12, borderRadius: 4 },
  habitInfo: { flex: 1 },
  habitTitle: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  habitTitleCompleted: { textDecorationLine: 'line-through', color: colors.textSecondary },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  streakText: { fontSize: 12, fontWeight: '700', color: colors.accentOrange },
  editBtn: { padding: spacing.sm, borderRadius: radii.md, backgroundColor: colors.borderLight },
  habitMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderLight },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  planType: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginLeft: 'auto' },
  miniProgressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  miniBarBg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border },
  miniBarFill: { height: 6, borderRadius: 3 },
  miniPct: { fontSize: 12, fontWeight: '700', width: 36, textAlign: 'right' },
  emptyState: { paddingVertical: spacing.xl, alignItems: 'center' },
  emptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.textSecondary },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8 },
});


