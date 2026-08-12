import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { getHabit, updateHabit } from '../../db/repositories/habitRepository';
import { getCategories } from '../../db/repositories/categoryRepository';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type EditHabitNavigation = NativeStackNavigationProp<RootStackParamList, 'EditHabit'>;

interface EditHabitRoute {
  params?: { habitId: string };
}

export default function EditHabit({ route, navigation }: { route: EditHabitRoute; navigation: EditHabitNavigation }) {
  const habitId = route.params?.habitId;
  if (!habitId) return null;
  const [habit, setHabit] = useState<{ id: string; title: string; categoryId?: string; frequency: string; planType: string } | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [frequency, setFrequency] = useState('daily');
  const [planType, setPlanType] = useState('Consistent');
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const data = await getHabit(habitId!);
    if (data) {
      setHabit(data);
      setTitle(data.title ?? '');
      setCategoryId(data.categoryId ?? undefined);
      setFrequency(data.frequency ?? 'daily');
      setPlanType(data.planType ?? 'Consistent');
    }
    const cats = await getCategories();
    setCategories(cats);
  }

  async function handleSave() {
    if (!title.trim()) return;
    await updateHabit(habitId!, { title: title.trim(), categoryId, frequency, planType });
    Alert.alert(t('common.saved'), t('habits.saveChanges'));
    navigation.goBack();
  }

  if (!habit) return <View style={styles.container}><Text style={styles.loadingText}>{t('common.loading')}</Text></View>;

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color={colors.textInverse} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('habits.editHabit')}</Text>
        <TouchableOpacity style={styles.saveHeaderBtn} onPress={handleSave}>
          <Text style={styles.saveHeaderText}>{t('common.save')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.label}>{t('habits.title')}</Text>
          <TextInput
            style={[styles.input, isRTL && styles.textRTL]}
            value={title}
            onChangeText={setTitle}
            placeholderTextColor={colors.textSecondary}
            textAlign={isRTL ? 'right' : 'left'}
          />

          <Text style={styles.label}>{t('habits.category')}</Text>
          <View style={styles.segmentRow}>
            {categories.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.segmentBtn, categoryId === c.id && styles.segmentBtnActive]}
                onPress={() => setCategoryId(c.id)}
              >
                <Text style={[styles.segmentText, categoryId === c.id && styles.segmentTextActive]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>{t('habits.frequency')}</Text>
          <View style={styles.segmentRow}>
            {['daily', 'weekly', 'monthly'].map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.segmentBtn, frequency === f && styles.segmentBtnActive]}
                onPress={() => setFrequency(f)}
              >
                <Text style={[styles.segmentText, frequency === f && styles.segmentTextActive]}>{t(`habits.${f}`)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>{t('habits.plan')}</Text>
          <View style={styles.segmentRow}>
            {['Consistent', 'Challenge'].map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.segmentBtn, planType === p && styles.segmentBtnActive]}
                onPress={() => setPlanType(p)}
              >
                <Text style={[styles.segmentText, planType === p && styles.segmentTextActive]}>{t(`habits.${p.toLowerCase()}`)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerBar: { height: 56, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  saveHeaderBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, backgroundColor: colors.accentBlue, borderRadius: radii.md },
  saveHeaderText: { color: colors.textInverse, fontWeight: '700', fontSize: 14 },
  scrollContent: { padding: spacing.lg },
  loadingText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  card: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderLight },
  label: { ...typography.body, color: colors.textPrimary, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.md },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary, fontSize: 14 },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  segmentBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segmentBtnActive: { backgroundColor: colors.accentBlue, borderColor: colors.accentBlue },
  segmentText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  segmentTextActive: { color: colors.textInverse },
  textRTL: { textAlign: 'right' },
});
