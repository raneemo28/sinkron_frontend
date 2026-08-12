import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { usersApi } from '../../api/users.api';
import { useAuth } from '../../app/providers/AuthProvider';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';
import { useSettingsStore } from '../../store/settingsStore';

export default function AccountSettings() {
  const settings = useSettingsStore();
  const [aiAccess, setAiAccess] = useState(settings.aiAccessEnabled);
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled);
  const { user } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    settings.load();
  }, []);

  async function loadSettings() {
    await settings.load();
    setAiAccess(settings.aiAccessEnabled);
    setNotificationsEnabled(settings.notificationsEnabled);
  }

  async function handleSave() {
    try {
      await settings.update({ aiAccessEnabled: aiAccess, notificationsEnabled: notificationsEnabled });
      await usersApi.updateSettings({ aiAccessEnabled: aiAccess, notificationsEnabled: notificationsEnabled });
      Alert.alert(t('accountSettings.saved'), t('accountSettings.settingsUpdated'));
    } catch (e) {
      Alert.alert(t('common.error'), extractErrorMessage(e, t('accountSettings.failedUpdateSettings')));
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('accountSettings.accountSettings')}</Text>

      <View style={styles.card}>
        <Text style={styles.label}>{t('auth.name')}</Text>
        <Text style={styles.value}>{user?.name ?? 'User'}</Text>

        <Text style={styles.label}>{t('auth.email')}</Text>
        <Text style={styles.value}>{user?.email ?? ''}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('accountSettings.preferences')}</Text>

        <View style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.label}>{t('accountSettings.aiAccess')}</Text>
            <Text style={styles.subLabel}>{t('accountSettings.aiAccessSub')}</Text>
          </View>
          <TouchableOpacity style={[styles.toggle, aiAccess && styles.toggleOn]} onPress={() => setAiAccess(!aiAccess)}>
            <View style={[styles.knob, aiAccess && styles.knobOn]} />
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.label}>{t('accountSettings.notifications')}</Text>
            <Text style={styles.subLabel}>{t('accountSettings.notificationsSub')}</Text>
          </View>
          <TouchableOpacity style={[styles.toggle, notificationsEnabled && styles.toggleOn]} onPress={() => setNotificationsEnabled(!notificationsEnabled)}>
            <View style={[styles.knob, notificationsEnabled && styles.knobOn]} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={handleSave}>
        <Text style={styles.primaryBtnText}>{t('accountSettings.saveChanges')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.lg },
  card: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radii.sm, marginBottom: spacing.md },
  label: { fontSize: 13, color: colors.textSecondary, fontWeight: '500', marginTop: spacing.sm },
  value: { fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  labelCol: { flex: 1, marginRight: spacing.md },
  subLabel: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  toggle: { width: 48, height: 28, borderRadius: 14, backgroundColor: colors.border, padding: 2 },
  toggleOn: { backgroundColor: colors.accentBlue },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.textInverse },
  knobOn: { transform: [{ translateX: 20 }] },
  primaryBtn: { marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.accentBlue, borderRadius: radii.sm, alignItems: 'center' },
  primaryBtnText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
});