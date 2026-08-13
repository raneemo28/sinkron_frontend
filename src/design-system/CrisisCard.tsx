import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing } from './tokens';
import { useTranslation } from 'react-i18next';

interface CrisisCardProps {
  onDismiss: () => void | Promise<void>;
  blockDays?: number;
}

export function CrisisCard({ onDismiss, blockDays }: CrisisCardProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('crisis.title')}</Text>
      <Text style={styles.body}>{t('crisis.body')}</Text>
      <Text style={styles.hotline}>{t('crisis.hotline')}</Text>
      {blockDays && blockDays > 0 && (
        <Text style={styles.blockText}>
          {t('crisis.blockNotice', 'The conversation will be blocked for {{days}} days after dismissing.', { days: blockDays })}
        </Text>
      )}
      <TouchableOpacity style={styles.button} onPress={onDismiss}>
        <Text style={styles.buttonText}>{t('crisis.dismiss')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.accentRed, padding: spacing.lg, borderRadius: 12 },
  title: { fontSize: 18, fontWeight: '700', color: colors.textInverse, marginBottom: spacing.sm },
  body: { fontSize: 14, color: colors.textInverse, marginBottom: spacing.sm },
  hotline: { fontSize: 16, fontWeight: '600', color: colors.textInverse, marginBottom: spacing.md },
  button: { backgroundColor: colors.textInverse, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 8, alignSelf: 'flex-end' },
  buttonText: { color: colors.accentRed, fontWeight: '600' },
  blockText: { color: colors.textInverse, fontSize: 12, marginBottom: spacing.md, textAlign: 'center', opacity: 0.9 },
});