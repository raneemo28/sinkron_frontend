import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { usersApi } from '../../api/users.api';
import { useAuth } from '../../app/providers/AuthProvider';
import { clearLocalDataExceptSession } from '../../db/utils/clearLocalData';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';

export default function Privacy() {
  const { logout } = useAuth();
  const { t } = useTranslation();

  async function handleDeleteAccount() {
    Alert.alert(
      t('profile.deleteAccount'),
      t('profile.deleteAccountConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
             try {
               await usersApi.deleteAccount({ confirm: true });
               await logout();
               Alert.alert(t('profile.accountDeleted'), t('profile.accountDeletedMessage'));
              } catch (e) {
                Alert.alert(t('common.error'), extractErrorMessage(e, t('profile.failedDeleteAccount')));
              }
          },
        },
      ]
    );
  }

  async function handleClearLocalData() {
    Alert.alert(
      t('privacy.clearLocalData'),
      t('privacy.clearLocalDataHint'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
             try {
               await clearLocalDataExceptSession();
               Alert.alert(t('privacy.cleared'), t('privacy.localCacheCleared'));
              } catch (e) {
                Alert.alert(t('common.error'), extractErrorMessage(e, t('privacy.failedClearLocalData')));
              }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('privacy.privacySecurity')}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('privacy.data')}</Text>
        <TouchableOpacity style={styles.item} onPress={handleClearLocalData}>
          <Text style={styles.itemText}>{t('privacy.clearLocalCache')}</Text>
          <Text style={styles.itemHint}>{t('privacy.clearLocalCacheHint')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('privacy.dangerZone')}</Text>
        <TouchableOpacity style={styles.dangerItem} onPress={handleDeleteAccount}>
          <Text style={styles.dangerText}>{t('privacy.deleteAccount')}</Text>
          <Text style={styles.dangerHint}>{t('privacy.deleteAccountHint')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.lg },
  section: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  item: { padding: spacing.md, backgroundColor: colors.surface, borderRadius: radii.sm, marginBottom: spacing.sm },
  itemText: { fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  itemHint: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  dangerItem: { padding: spacing.md, backgroundColor: colors.surface, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.accentRed },
  dangerText: { fontSize: 16, color: colors.accentRed, fontWeight: '700' },
  dangerHint: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
});