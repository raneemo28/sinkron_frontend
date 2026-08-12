import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import EmotionalTrend from '../insights/EmotionalTrend';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../store/settingsStore';

type JournalHomeNavigation = { navigate: (screen: string, params?: object) => void };

export default function JournalHome({ navigation }: { navigation: JournalHomeNavigation }) {
  const { t, i18n } = useTranslation();
  const aiEnabled = useSettingsStore((s) => s.aiAccessEnabled);

  function handleNewCheckin() {
    if (!aiEnabled) {
      Alert.alert(
        t('journal.aiDisabledTitle'),
        t('journal.aiDisabledBody'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('journal.aiDisabledButton'), onPress: () => navigation.navigate('Profile', { screen: 'AccountSettings' }) },
        ]
      );
      return;
    }
    navigation.navigate('ConversationScreen', { type: 'reflective_journal' });
  }

  const isAr = i18n.language === 'ar';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{isAr ? 'المفكرة التأملية' : 'Journal & Reflection'}</Text>
        <Text style={styles.headerSubtitle}>{isAr ? 'تتبع مسار أفكارك ومشاعرك مع سنكرون' : 'Reflect on your daily cognitive alignment with Sinkron'}</Text>
      </View>

      <TouchableOpacity
        style={[styles.newBtn, !aiEnabled && styles.newBtnDisabled]}
        onPress={handleNewCheckin}
        disabled={!aiEnabled}
      >
        <Ionicons name="add-circle" size={20} color={colors.textInverse} />
        <Text style={styles.newBtnText}>{t('journal.newCheckin')}</Text>
      </TouchableOpacity>

      <View style={styles.emptyState}>
        <Ionicons name="document-text-outline" size={48} color={colors.textSecondary} />
        <Text style={styles.emptyText}>{isAr ? 'لا توجد إدخالات يومية بعد' : 'No journal entries yet'}</Text>
        <Text style={styles.emptySubtext}>{isAr ? 'ابدأ تسجيلاً جديداً لرؤية سجل محادثاتك هنا' : 'Start a new check-in to see your conversation history here'}</Text>
      </View>

      <View style={styles.trendSection}>
        <View style={styles.trendHeader}>
          <Text style={styles.trendTitle}>{t('dashboard.emotionalTrend')}</Text>
          <View style={styles.trendBadge}>
            <Text style={styles.trendBadgeText}>7 Days</Text>
          </View>
        </View>
        <EmotionalTrend />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  newBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.md, backgroundColor: colors.primary, borderRadius: radii.lg },
  newBtnDisabled: { backgroundColor: colors.border },
  newBtnText: { color: colors.textInverse, fontWeight: '700', fontSize: 15 },
  emptyState: { paddingVertical: spacing.xl, alignItems: 'center', paddingHorizontal: spacing.lg },
  emptyText: { fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: spacing.md },
  emptySubtext: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs, textAlign: 'center' },
  trendSection: { marginTop: spacing.md, paddingHorizontal: spacing.lg },
  trendHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  trendTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, textTransform: 'uppercase', letterSpacing: 0.5 },
  trendBadge: { backgroundColor: colors.border, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm },
  trendBadgeText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
});

