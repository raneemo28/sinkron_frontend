import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { colors, spacing, radii, typography, getHabitColor } from '../../design-system/tokens';
import { getHabit, archiveHabit, deleteHabit } from '../../db/repositories/habitRepository';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type HabitDetailNavigation = NativeStackNavigationProp<RootStackParamList, 'HabitDetail'>;

interface HabitDetailRoute {
  params: { habitId: string };
}

export default function HabitDetail({ route, navigation }: { route: HabitDetailRoute; navigation: HabitDetailNavigation }) {
  const { habitId } = route.params;
  const [habit, setHabit] = useState<{ id: string; title: string; frequency: string; planType: string; coreValue?: string } | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    loadHabit();
  }, [habitId]);

  async function loadHabit() {
    const data = await getHabit(habitId);
    setHabit(data);
  }

  async function handleArchive() {
    Alert.alert(t('habits.archiveHabit'), t('habits.archiveConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('habits.archive'), onPress: async () => { await archiveHabit(habitId); navigation.goBack(); } },
    ]);
  }

  async function handleDelete() {
    Alert.alert(t('habits.deleteHabit'), t('habits.deleteConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await deleteHabit(habitId); navigation.goBack(); } },
    ]);
  }

  if (!habit) return <View style={styles.container}><Text style={styles.loadingText}>{t('common.loading')}</Text></View>;

  const color = getHabitColor(habit.id);

  return (
    <View style={styles.container}>
      <View style={[styles.colorBar, { backgroundColor: color }]} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerCard}>
          <Text style={styles.title}>{habit.title}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.metaBadge, { backgroundColor: color + '20' }]}>
              <Text style={[styles.metaBadgeText, { color }]}>{habit.frequency}</Text>
            </View>
            <View style={[styles.metaBadge, { backgroundColor: colors.borderLight }]}>
              <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>{habit.planType}</Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>{t('habits.details')}</Text>
          <View style={styles.detailRow}>
            <Ionicons name="repeat-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.detailLabel}>{t('habits.frequency')}</Text>
            <Text style={styles.detailValue}>{habit.frequency}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="trophy-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.detailLabel}>{t('habits.plan')}</Text>
            <Text style={styles.detailValue}>{habit.planType}</Text>
          </View>
          {habit.coreValue && (
            <View style={styles.detailRow}>
              <Ionicons name="heart-outline" size={20} color={colors.textSecondary} />
              <Text style={styles.detailLabel}>{t('habits.coreValue')}</Text>
              <Text style={styles.detailValue}>{habit.coreValue}</Text>
            </View>
          )}
        </View>

        <View style={styles.actionsCard}>
          <TouchableOpacity style={[styles.actionBtn, styles.editBtn]} onPress={() => navigation.navigate('EditHabit', { habitId })}>
            <Ionicons name="pencil-outline" size={20} color={colors.textInverse} />
            <Text style={styles.actionBtnText}>{t('habits.editHabit')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.archiveBtn]} onPress={handleArchive}>
            <Ionicons name="archive-outline" size={20} color={colors.textInverse} />
            <Text style={styles.actionBtnText}>{t('habits.archiveHabit')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={20} color={colors.textInverse} />
            <Text style={styles.actionBtnText}>{t('common.delete')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  colorBar: { height: 6, width: '100%' },
  scrollContent: { padding: spacing.lg },
  loadingText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  headerCard: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radii.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  metaRow: { flexDirection: 'row', gap: spacing.sm },
  metaBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.md },
  metaBadgeText: { fontSize: 12, fontWeight: '700' },
  detailsCard: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radii.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  detailLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  detailValue: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
  actionsCard: { gap: spacing.sm },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg },
  editBtn: { backgroundColor: colors.accentBlue },
  archiveBtn: { backgroundColor: colors.accentOrange },
  deleteBtn: { backgroundColor: colors.accentRed },
  actionBtnText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
});
