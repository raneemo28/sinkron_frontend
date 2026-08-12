import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, StackScreen } from '../../app/providers';
import CalendarStack from './CalendarStack';
import BadgesStack from './BadgesStack';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, typography } from '../../design-system/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

type InsightsStackParamList = {
  InsightsHome: undefined;
  Calendar: undefined;
  Badges: undefined;
};

type NavigationProp = NativeStackNavigationProp<InsightsStackParamList>;

function InsightsHome() {
  const navigation = useNavigation<NavigationProp>();
  const { t } = useTranslation();

  const items = [
    { name: 'Calendar', label: t('insights.calendar'), icon: 'calendar' as const, description: t('insights.calendarDescription') },
    { name: 'Badges', label: t('insights.badges'), icon: 'trophy' as const, description: t('insights.badgesDescription') },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('insights.insights')}</Text>
      <View style={styles.grid}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.name}
            style={styles.card}
            onPress={() => navigation.navigate(item.name as 'Calendar' | 'Badges')}
          >
            <Ionicons name={item.icon} size={32} color={colors.primary} />
            <Text style={styles.cardTitle}>{item.label}</Text>
            <Text style={styles.cardDescription}>{item.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const InsightsStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="InsightsHome" component={InsightsHome} />
      <StackScreen name="Calendar" component={CalendarStack} />
      <StackScreen name="Badges" component={BadgesStack} />
    </Stack>
  );
};

export default InsightsStack;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardTitle: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
  cardDescription: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
