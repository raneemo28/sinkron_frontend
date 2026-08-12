import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ScrollView } from 'react-native';
import { useAuth } from '../../app/providers/AuthProvider';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';

type ConsentScreenNavigation = { replace: (screen: string, params?: object) => void; navigate: (screen: string, params?: object) => void };

export default function ConsentScreen({ navigation }: { navigation: ConsentScreenNavigation }) {
  const { giveConsent, logout } = useAuth();
  const { t } = useTranslation();

  const handleAccept = async () => {
    try {
      await giveConsent();
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert(t('common.error'), extractErrorMessage(e, t('consent.failedSaveConsent')));
    }
  };

  const handleDecline = async () => {
    try {
      await logout();
    } catch (e) {
      console.error('Logout failed:', e);
    } finally {
      navigation.replace('Login');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <View style={styles.navBack} />
        <View style={styles.navbarTitleRow}>
          <Image source={require('../../../../assets/icon.png')} style={styles.navIcon} />
          <Text style={styles.navbarTitle}>{t('app.name', 'Sinkron')}</Text>
        </View>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>{t('consent.welcomeToSinkron')}</Text>
        <Text style={styles.subtitle}>{t('consent.pleaseReadAccept')}</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('consent.appPurpose')}</Text>
          <Text style={styles.cardText}>
            {t('consent.appPurposeText')}
          </Text>

          <Text style={styles.cardTitle}>{t('consent.notForTreatment')}</Text>
          <Text style={styles.cardText}>
            {t('consent.notForTreatmentText')}
          </Text>

          <Text style={styles.cardTitle}>{t('consent.ifYouNeedHelp')}</Text>
          <Text style={styles.cardText}>
            {t('consent.ifYouNeedHelpText')}
          </Text>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleAccept}>
          <Text style={styles.primaryBtnText}>{t('consent.iUnderstandAccept')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={handleDecline}>
          <Text style={styles.secondaryBtnText}>{t('consent.iDoNotAgree')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  navbar: {
    height: 56,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  navBack: { width: 32 },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  navPlaceholder: { width: 32 },
  scrollContent: { padding: spacing.lg },
  title: { fontSize: 28, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm, textAlign: 'center' },
  subtitle: { fontSize: 16, color: colors.textSecondary, marginBottom: spacing.lg, textAlign: 'center' },
  card: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radii.lg, marginBottom: spacing.lg },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.sm, marginTop: spacing.sm },
  cardText: { fontSize: 16, color: colors.textSecondary, lineHeight: 22 },
  bold: { fontWeight: '700', color: colors.textPrimary },
  primaryBtn: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radii.lg, alignItems: 'center', marginBottom: spacing.sm },
  primaryBtnText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
  secondaryBtn: { padding: spacing.md, borderRadius: radii.lg, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  secondaryBtnText: { color: colors.textSecondary, fontWeight: '600', fontSize: 16 },
});
