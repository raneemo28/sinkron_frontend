import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import EmotionalTrend from '../insights/EmotionalTrend';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../store/settingsStore';

const MOCK_CHATS = [
  { id: '1', titleKey: 'journal.morningReflection', date: '2026-07-28', preview: 'Reflection on morning productivity and focus. Feeling highly energetic', sentimentScore: 0.8, toneTag: 'Energetic & Focused' },
  { id: '2', titleKey: 'journal.eveningCheckin', date: '2026-07-27', preview: 'Processing evening thoughts about career trajectory. A bit of anxiety regarding deadline...', sentimentScore: 0.3, toneTag: 'Contemplative' },
];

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

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('journal.recentChats')}</Text>
        <TouchableOpacity onPress={() => Alert.alert(t('journal.comingSoon'), t('journal.fullHistoryComingSoon'))}>
          <Text style={styles.seeAllText}>See all</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={MOCK_CHATS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.chatCard} onPress={() => navigation.navigate('ConversationScreen', { conversationId: item.id })}>
            <View style={styles.chatIcon}>
              <Ionicons name="chatbubble-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.chatContent}>
              <View style={styles.chatHeader}>
                <Text style={styles.chatDate}>{item.date}</Text>
                {item.toneTag && (
                  <View style={styles.toneBadge}>
                    <Text style={styles.toneText}>{item.toneTag}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.chatPreview} numberOfLines={2}>{item.preview}</Text>
            </View>
          </TouchableOpacity>
        )}
      />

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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, textTransform: 'uppercase', letterSpacing: 0.5 },
  seeAllText: { fontSize: 13, fontWeight: '600', color: colors.accentBlue },
  chatCard: { flexDirection: 'row', alignItems: 'flex-start', padding: spacing.md, marginHorizontal: spacing.lg, marginBottom: spacing.sm, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderLight },
  chatIcon: { width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.accentBlue + '15', alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  chatContent: { flex: 1 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  chatDate: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  toneBadge: { backgroundColor: colors.accentGreen + '15', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm },
  toneText: { fontSize: 11, fontWeight: '600', color: colors.accentGreen },
  chatPreview: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  trendSection: { marginTop: spacing.md, paddingHorizontal: spacing.lg },
  trendHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  trendTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, textTransform: 'uppercase', letterSpacing: 0.5 },
  trendBadge: { backgroundColor: colors.border, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm },
  trendBadgeText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
});
