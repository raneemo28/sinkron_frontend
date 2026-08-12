import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, typography } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { useSettingsStore, type AppSettings } from '../../store/settingsStore';

export default function Appearance() {
  const settings = useSettingsStore();
  const { t } = useTranslation();

  useEffect(() => {
    settings.load();
  }, []);

  async function setTheme(theme: AppSettings['theme']) {
    await settings.update({ theme });
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('appearance.appearance')}</Text>
      {settings._loaded && <Text style={styles.subtitle}>{t('appearance.currentTheme', { theme: settings.theme })}</Text>}
      <ThemeOption label={t('appearance.light')} active={settings.theme === 'light'} onPress={() => setTheme('light')} />
      <ThemeOption label={t('appearance.dark')} active={settings.theme === 'dark'} onPress={() => setTheme('dark')} />
      <ThemeOption label={t('appearance.system')} active={settings.theme === 'system'} onPress={() => setTheme('system')} />
    </View>
  );
}

function ThemeOption({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.item, active && styles.itemActive]} onPress={onPress}>
      <Text style={[styles.itemText, active && styles.itemTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.lg },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  item: { padding: spacing.md, backgroundColor: colors.surface, borderRadius: 8, marginBottom: spacing.sm },
  itemActive: { borderWidth: 2, borderColor: colors.accentBlue },
  itemText: { fontSize: 16, color: colors.textPrimary },
  itemTextActive: { color: colors.accentBlue, fontWeight: '700' },
});