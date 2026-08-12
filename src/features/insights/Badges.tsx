import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { BadgeIcon } from '../../design-system/BadgeIcon';
import { getAllBadges, getUserBadges, checkAndUnlockBadges } from '../../db/repositories/badgeRepository';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/providers/AuthProvider';
import { Ionicons } from '@expo/vector-icons';

const BADGE_CRITERIA: Record<string, string> = {
  badge_first_step: 'completeFirstHabit',
  badge_week_warrior: 'weekWarrior',
  badge_month_champion: 'monthChampion',
  badge_thinker: 'thinker',
  badge_explorer: 'explorer',
  badge_communicator: 'communicator',
};

export default function Badges() {
  const [badges, setBadges] = useState<{ id: string; name: string; description: string | null; icon: string | null; criteria: string | null }[]>([]);
  const [userBadgeIds, setUserBadgeIds] = useState<Set<string>>(new Set());
  const { t } = useTranslation();
  const { user } = useAuth();
  const userId = user?.id ?? 'local_user';

  useEffect(() => {
    loadBadges();
  }, []);

  async function loadBadges() {
    const all = await getAllBadges();
    const userBadges = await getUserBadges(userId);
    const unlocked = new Set<string>(userBadges.map((b: any) => b.badgeId).filter((id: any): id is string => id !== null));
    setUserBadgeIds(unlocked);
    setBadges(all);
  }

  async function handleCheckUnlocks() {
    const newUnlocks = await checkAndUnlockBadges(userId);
    if (newUnlocks.length > 0) {
      Alert.alert(t('badges.newBadges'), t('badges.youUnlocked', { count: newUnlocks.length }));
    }
    await loadBadges();
  }

  const renderItem = ({ item }: { item: { id: string; name: string; nameAr?: string } }) => {
    const unlocked = userBadgeIds.has(item.id);
    const criteriaKey = BADGE_CRITERIA[item.id] ?? 'keepGoing';
    return (
      <View style={styles.badgeCard}>
        <View style={[styles.badgeRing, !unlocked && styles.badgeRingLocked]}>
          <BadgeIcon name={item.name} locked={!unlocked} size={56} />
        </View>
        <Text style={[styles.name, !unlocked && styles.lockedText]}>{item.name}</Text>
        <Text style={styles.nameAr}>{item.nameAr}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.header}>{t('badges.badges')}</Text>
          <Text style={styles.headerSubtitle}>{t('badges.subtitle')}</Text>
        </View>
        <TouchableOpacity style={styles.checkBtn} onPress={handleCheckUnlocks}>
          <Ionicons name="refresh" size={18} color={colors.textInverse} />
          <Text style={styles.checkText}>{t('badges.check')}</Text>
        </TouchableOpacity>
      </View>
      <FlatList 
        data={badges} 
        numColumns={3} 
        keyExtractor={(item) => item.id} 
        renderItem={renderItem} 
        contentContainerStyle={styles.grid}
        ListEmptyComponent={<Text style={styles.empty}>{t('badges.noBadgesYet')}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.sm },
  header: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  checkBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, backgroundColor: colors.accentBlue, borderRadius: radii.md },
  checkText: { color: colors.textInverse, fontWeight: '600', fontSize: 14 },
  grid: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  badgeCard: { flex: 1, alignItems: 'center', margin: spacing.sm, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderLight },
  badgeRing: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.accentOrange, marginBottom: spacing.sm },
  badgeRingLocked: { borderColor: colors.border },
  name: { marginTop: spacing.xs, fontSize: 13, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
  lockedText: { color: colors.textSecondary },
  nameAr: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.textSecondary, fontSize: 14 },
});
