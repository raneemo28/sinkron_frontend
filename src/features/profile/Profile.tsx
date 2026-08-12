import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { hasFailedSyncItems, clearFailedSyncItems } from '../../sync/netListener';
import { usersApi } from '../../api/users.api';
import { useAuth } from '../../app/providers/AuthProvider';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';
import { setupLanguage } from '../../i18n';
import { useSettingsStore } from '../../store/settingsStore';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
];

type ProfileNavigation = { navigate: (screen: string, params?: object) => void };

export default function Profile({ navigation }: { navigation: ProfileNavigation }) {
  const [syncFailed, setSyncFailed] = useState(false);
  const [profileName, setProfileName] = useState('');
  const settings = useSettingsStore();
  const { logout, user } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    settings.load();
    checkSyncFailed();
    loadProfile();
  }, []);

  async function loadSettings() {
    await settings.load();
  }

  async function checkSyncFailed() {
    const failed = await hasFailedSyncItems();
    setSyncFailed(failed);
  }

  async function loadProfile() {
    try {
      const { data } = await usersApi.getProfile();
      if (data?.name) setProfileName(data.name);
    } catch {
      if (user?.name) setProfileName(user.name);
    }
  }

  async function handleLanguageChange() {
    const newLang = settings.language === 'en' ? 'ar' : 'en';
    await settings.update({ language: newLang });
    setupLanguage(newLang);
    Alert.alert(t('profile.languageChanged'), t('profile.appWillReload'));
  }

  const langLabel = settings.language === 'ar' ? t('profile.switchToEnglish') : t('profile.switchToArabic');

  async function handleRetrySync() {
    Alert.alert(t('profile.syncFailed'), t('profile.syncFailedMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.retry'), onPress: async () => { await clearFailedSyncItems(); setSyncFailed(false); } },
    ]);
  }

  async function handleDeleteAccount() {
    Alert.alert(t('profile.deleteAccount'), t('profile.deleteAccountConfirm'), [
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
    ]);
  }

  const avatarUrl = user?.avatarUrl;

  return (
    <View style={styles.container}>
      {syncFailed && (
        <View style={styles.syncBanner}>
          <Text style={styles.syncBannerText}>{t('profile.syncFailedBanner')}</Text>
          <TouchableOpacity onPress={handleRetrySync}>
            <Text style={styles.syncRetryText}>{t('profile.retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={40} color={colors.textInverse} />
            </View>
          )}
          <View style={styles.onlineIndicator} />
        </View>
        <Text style={styles.profileName}>{profileName || user?.name || 'User'}</Text>
        <Text style={styles.profileEmail}>{user?.email}</Text>
      </View>

      <View style={styles.menuGroup}>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AccountSettingsScreen')}>
          <View style={[styles.menuIcon, { backgroundColor: colors.accentBlue + '20' }]}>
            <Ionicons name="person-outline" size={20} color={colors.accentBlue} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>{t('profile.accountSettings')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('NotificationsScreen')}>
          <View style={[styles.menuIcon, { backgroundColor: colors.accentOrange + '20' }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.accentOrange} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>{t('profile.notifications')}</Text>
            <Text style={styles.menuSubtitle}>{t('notifications.receiveReminders')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('PrivacyScreen')}>
          <View style={[styles.menuIcon, { backgroundColor: colors.accentGreen + '20' }]}>
            <Ionicons name="shield-outline" size={20} color={colors.accentGreen} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>{t('profile.privacy')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AppearanceScreen')}>
          <View style={[styles.menuIcon, { backgroundColor: colors.accentPurple + '20' }]}>
            <Ionicons name="color-palette-outline" size={20} color={colors.accentPurple} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>{t('profile.appearance')}</Text>
          </View>
          <View style={styles.menuRight}>
            <Text style={styles.languageText}>{settings?.language === 'ar' ? 'العربية' : 'English'}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.outlineBtn} onPress={handleLanguageChange}>
        <Text style={styles.outlineBtnText}>{langLabel}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.signOutBtn} onPress={async () => { await logout(); }}>
        <Ionicons name="log-out-outline" size={20} color={colors.textSecondary} />
        <Text style={styles.signOutText}>{t('auth.signOut')}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.dangerBtn} onPress={handleDeleteAccount}>
        <Ionicons name="person-remove-outline" size={20} color={colors.accentRed} />
        <Text style={styles.dangerBtnText}>{t('profile.deleteAccount')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  syncBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.accentRed, padding: spacing.md, borderRadius: radii.md, marginBottom: spacing.md },
  syncBannerText: { color: colors.textInverse, fontSize: 14, fontWeight: '600', flex: 1 },
  syncRetryText: { color: colors.textInverse, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  profileHeader: { alignItems: 'center', marginBottom: spacing.lg },
  avatarContainer: { position: 'relative', marginBottom: spacing.md },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: colors.surface },
  avatarPlaceholder: { backgroundColor: colors.accentBlue, alignItems: 'center', justifyContent: 'center' },
  onlineIndicator: { position: 'absolute', bottom: 4, right: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.accentGreen, borderWidth: 2, borderColor: colors.surface },
  profileName: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.xs },
  profileEmail: { ...typography.caption, color: colors.textSecondary },
  menuGroup: { backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden', marginBottom: spacing.lg },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  menuIcon: { width: 36, height: 36, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  menuTextContainer: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  menuSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  languageText: { fontSize: 13, color: colors.accentBlue, fontWeight: '600' },
  outlineBtn: { padding: spacing.md, borderRadius: radii.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: spacing.sm },
  outlineBtnText: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: spacing.sm },
  signOutText: { color: colors.textSecondary, fontWeight: '600', fontSize: 15 },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.accentRed + '15', borderWidth: 1, borderColor: colors.accentRed + '30' },
  dangerBtnText: { color: colors.accentRed, fontWeight: '700', fontSize: 15 },
});