import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radii, getHabitColor } from '../../design-system/tokens';
import { useHabits, completeHabitAction } from './hooks/useHabits';
import { useNetListener } from '../../sync/netListener';
import { FlameStreak } from '../../design-system/FlameStreak';
import { getCategories } from '../../db/repositories/categoryRepository';
import { archiveHabit, getCompletionLogsForHabits } from '../../db/repositories/habitRepository';
import { useTranslation } from 'react-i18next';
import type { Habit } from './hooks/useHabits';

export default function HabitList({ navigation }: { navigation: { navigate: (screen: string, params?: object) => void } }) {
  const { habits, loading, refetch } = useHabits();
  const [categories, setCategories] = useState<{ id: string; name: string; hasHabits?: boolean }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [todayLogs, setTodayLogs] = useState<Record<string, boolean>>({});
  const { t, i18n } = useTranslation();

  useNetListener();

  React.useEffect(() => {
    loadCategories();
  }, []);

  React.useEffect(() => {
    async function loadTodayLogs() {
      if (!habits.length) return;
      const habitIds = habits.map((h) => h.id);
      const logs = await getCompletionLogsForHabits(habitIds);
      const today = new Date().toISOString().split('T')[0];
      const map: Record<string, boolean> = {};
      for (const habitId of habitIds) {
        map[habitId] = (logs[habitId] ?? []).some((l: any) => l.date === today || l.completedAt?.toISOString().startsWith(today));
      }
      setTodayLogs(map);
    }
    loadTodayLogs();
  }, [habits]);

  async function loadCategories() {
    const cats = await getCategories();
    setCategories(cats);
  }

  const handleComplete = async (habitId: string) => {
    await completeHabitAction(habitId);
    refetch();
  };

  function handleCreateHabit() {
    navigation.navigate('Journal', { screen: 'SocraticLoopScreen', params: { type: 'socratic_questioning' } });
  }

  function handleOpenArchived() {
    setShowArchived(!showArchived);
  }

  function handleOpenCategories() {
    navigation.navigate('CategoryManager');
  }

  const filteredHabits = habits.filter((h) => {
    if (h.isDeleted) return false;
    if (showArchived) return h.isArchived;
    if (h.isArchived) return false;
    if (selectedCategory !== 'all' && h.categoryId !== selectedCategory) return false;
    return true;
  });

  const renderHabitItem = ({ item }: { item: Habit }) => {
    const color = getHabitColor(item.id);
    const isCompleted = todayLogs[item.id] || false;
    const streak = item.currentStreak || 0;
    const categoryName = categories.find((c) => c.id === item.categoryId)?.name || (i18n.language === 'ar' ? 'العامة' : 'General');

    return (
      <View style={styles.habitCard}>
        <View style={[styles.colorBar, { backgroundColor: color }]} />
        <View style={styles.habitContent}>
          <View style={styles.habitHeader}>
            <View style={styles.habitTitleRow}>
              <Text style={styles.habitTitle}>{item.title}</Text>
              <View style={[styles.categoryPill, { backgroundColor: color + '20' }]}>
                <Text style={[styles.categoryPillText, { color }]}>{categoryName}</Text>
              </View>
            </View>
            <Text style={styles.habitCoreValue}>{item.coreValue}</Text>
          </View>

          <View style={styles.habitFooter}>
            <View style={styles.habitMeta}>
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={12} color={colors.accentOrange} />
                <Text style={styles.streakText}>{streak} {i18n.language === 'ar' ? 'يوم' : 'days'}</Text>
              </View>
              <Text style={styles.metaText}>{item.scheduledTime} • {item.duration}m</Text>
              <Text style={[styles.planType, { color }]}>{item.planType}</Text>
            </View>

            <View style={styles.habitActions}>
              <TouchableOpacity
                style={[styles.completeBtn, { backgroundColor: color + '20', borderColor: color }]}
                onPress={() => handleComplete(item.id)}
              >
                <Ionicons name="checkmark-circle" size={20} color={color} />
                <Text style={[styles.completeBtnText, { color }]}>{t('habits.completed')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => navigation.navigate('EditHabit', { habitId: item.id })}
              >
                <Ionicons name="pencil" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  if (item.isArchived) {
                    navigation.navigate('ArchivedHabits');
                  } else {
                    Alert.alert(t('habits.archiveHabit'), t('habits.archiveConfirm'), [
                      { text: t('common.cancel'), style: 'cancel' },
                      { text: t('habits.archive'), onPress: async () => { await archiveHabit(item.id); refetch(); } },
                    ]);
                  }
                }}
              >
                 <Ionicons name={item.isArchived ? ("return-down-back" as any) : "archive"} size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{showArchived ? t('habits.archivedHabits') : t('habits.myHabits')}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleOpenCategories}>
            <Ionicons name="pricetag" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={handleCreateHabit}>
            <Ionicons name="add" size={20} color={colors.textInverse} />
            <Text style={styles.addBtnText}>{t('habits.addHabit')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.categoryFilters}>
        <TouchableOpacity
          style={[styles.filterPill, !showArchived && selectedCategory === 'all' && styles.filterPillActive]}
          onPress={() => { setShowArchived(false); setSelectedCategory('all'); }}
        >
          <Text style={[styles.filterPillText, !showArchived && selectedCategory === 'all' && styles.filterPillTextActive]}>
            {i18n.language === 'ar' ? 'الكل' : 'All'}
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.filterPill, !showArchived && selectedCategory === cat.id && styles.filterPillActive]}
            onPress={() => { setShowArchived(false); setSelectedCategory(cat.id); }}
          >
            <Text style={[styles.filterPillText, !showArchived && selectedCategory === cat.id && styles.filterPillTextActive]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[styles.filterPill, showArchived && styles.filterPillArchived]}
          onPress={handleOpenArchived}
        >
          <Text style={[styles.filterPillText, showArchived && styles.filterPillTextArchived]}>
            {t('habits.archivedHabits')}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.loading}>{t('common.loading')}</Text>
      ) : (
        <FlatList
          data={filteredHabits}
          keyExtractor={(item) => item.id}
          renderItem={renderHabitItem}
          ListEmptyComponent={<Text style={styles.empty}>{t('habits.noHabitsYet')}</Text>}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1, justifyContent: 'flex-end' },
  headerBtn: { padding: spacing.sm, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md },
  addBtnText: { color: colors.textInverse, fontSize: 12, fontWeight: '700' },
  categoryFilters: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' },
  filterPill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterPillArchived: { backgroundColor: colors.accentOrange + '20', borderColor: colors.accentOrange },
  filterPillText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  filterPillTextActive: { color: colors.textInverse },
  filterPillTextArchived: { color: colors.accentOrange },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  habitCard: { backgroundColor: colors.surface, borderRadius: radii.lg, marginBottom: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight },
  colorBar: { height: 4, width: '100%' },
  habitContent: { padding: spacing.md },
  habitHeader: { marginBottom: spacing.sm },
  habitTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  habitTitle: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  categoryPill: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm },
  categoryPillText: { fontSize: 10, fontWeight: '700' },
  habitCoreValue: { ...typography.caption, color: colors.textSecondary },
  habitFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  habitMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  streakText: { fontSize: 11, fontWeight: '700', color: colors.accentOrange },
  metaText: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },
  planType: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  habitActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  completeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm, borderWidth: 1 },
  completeBtnText: { fontSize: 11, fontWeight: '700' },
  iconBtn: { padding: spacing.sm, borderRadius: radii.sm, backgroundColor: colors.borderLight },
  loading: { textAlign: 'center', marginTop: spacing.xl, color: colors.textSecondary },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.textSecondary, fontSize: 14 },
});

