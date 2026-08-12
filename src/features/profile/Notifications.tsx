import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { colors, spacing, typography } from '../../design-system/tokens';
import { getNotificationPermissionStatus, requestNotificationPermission, registerForPushNotifications, scheduleDaily6PmReminder, cancelDaily6PmReminder } from '../../notifications';
import { useTranslation } from 'react-i18next';

export default function Notifications() {
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<string>('undetermined');
  const { t } = useTranslation();

  useEffect(() => {
    loadPermissionStatus();
  }, []);

  async function loadPermissionStatus() {
    const status = await getNotificationPermissionStatus();
    setPermission(status);
    setEnabled(status === 'granted');
  }

  async function handleToggle() {
    if (enabled) {
      setEnabled(false);
      await cancelDaily6PmReminder();
      return;
    }

    const status = await requestNotificationPermission();
    setPermission(status);

    if (status === 'granted') {
      setEnabled(true);
      const token = await registerForPushNotifications();
      if (token) {
        await scheduleDaily6PmReminder();
        Alert.alert(t('notifications.success'), t('notifications.notificationsEnabled'));
      }
    } else {
      Alert.alert(t('notifications.permissionDenied'), t('notifications.enableNotifications'));
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('notifications.notifications')}</Text>
      <View style={styles.row}>
        <View style={styles.labelCol}>
          <Text style={styles.label}>{t('notifications.enableNotificationsTitle')}</Text>
          <Text style={styles.subLabel}>{t('notifications.receiveReminders')}</Text>
        </View>
        <TouchableOpacity style={[styles.toggle, enabled && styles.toggleOn]} onPress={handleToggle}>
          <View style={[styles.knob, enabled && styles.knobOn]} />
        </TouchableOpacity>
      </View>
      <Text style={styles.statusText}>{t('notifications.status')}: {permission}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, backgroundColor: colors.surface, borderRadius: 8 },
  labelCol: { flex: 1 },
  label: { fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  subLabel: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  toggle: { width: 48, height: 28, borderRadius: 14, backgroundColor: colors.border, padding: 2 },
  toggleOn: { backgroundColor: colors.accentBlue },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.textInverse },
  knobOn: { transform: [{ translateX: 20 }] },
  statusText: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.md },
});