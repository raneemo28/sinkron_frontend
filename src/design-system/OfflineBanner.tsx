import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing } from './tokens';
import { useTranslation } from 'react-i18next';

export function OfflineBanner() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{t('common.offlineMessage', 'You are offline — changes will sync when connected')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.accentOrange, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: 'center' },
  text: { color: colors.textInverse, fontSize: 13, fontWeight: '600' },
});