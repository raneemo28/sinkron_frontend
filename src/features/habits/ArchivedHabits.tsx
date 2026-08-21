import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { colors, spacing, radii, typography, getHabitColor } from '../../design-system/tokens';
import { getHabits, deleteHabit, unarchiveHabit } from '../../db/repositories/habitRepository';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

type ArchivedHabitsNavigation = { navigate: (screen: string, params?: object) => void };

export default function ArchivedHabits({ navigation }: { navigation: ArchivedHabitsNavigation }) {
  const [habits, setHabits] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    loadArchived();
  }, []);

  async function loadArchived() {
    const data = await getHabits();
    const archived = data.filter((h: any) => h.isDeleted);
    setHabits(archived);
  }

  async function handleDelete(id: string) {
    Alert.alert(t('habits.deleteForever'), t('habits.cannotUndo'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await deleteHabit(id); await loadArchived(); } },
    ]);
  }

  async function handleRestore(id: string) {
    await unarchiveHabit(id);
    await loadArchived();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('habits.archivedHabits')}</Text>
        <Text style={styles.headerSubtitle}>{t('habits.archivedSubtitle', 'Restore or permanently delete archived habits')}</Text>
      </View>
      <FlatList
        data={habits}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const color = getHabitColor(item.id);
          return (
            <View style={styles.item}>
              <View style={[styles.colorBar, { backgroundColor: color }]} />
              <View style={styles.info}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.sub}>{item.frequency} • {item.planType}</Text>
              </View>
              <TouchableOpacity accessible={true} accessibilityRole="button" style={styles.restoreBtn} onPress={() => handleRestore(item.id)}>
                <Ionicons name="return-down-back" size={18} color={colors.textInverse} />
              </TouchableOpacity>
              <TouchableOpacity accessible={true} accessibilityRole="button" style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                <Ionicons name="trash-outline" size={18} color={colors.textInverse} />
              </TouchableOpacity>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>{t('habits.noArchivedHabits')}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginBottom: spacing.sm, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderLight, overflow: 'hidden' },
  colorBar: { width: 4, height: '100%', position: 'absolute', left: 0, top: 0, bottom: 0 },
  info: { flex: 1, padding: spacing.md, paddingLeft: spacing.lg },
  title: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  deleteBtn: { padding: spacing.sm, backgroundColor: colors.accentRed, borderRadius: radii.sm, marginRight: spacing.sm },
  restoreBtn: { padding: spacing.sm, backgroundColor: colors.accentGreen, borderRadius: radii.sm },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.textSecondary },
});
