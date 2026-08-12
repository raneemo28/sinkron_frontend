import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, ScrollView, Image } from 'react-native';
import { z } from 'zod';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { authApi } from '../../api/auth.api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage, translateNetworkError } from '../../utils/errorMessages';

type ForgotPasswordScreenNavigation = { navigate: (screen: string, params?: object) => void; goBack: () => void };

export default function ForgotPasswordScreen({ navigation }: { navigation: ForgotPasswordScreenNavigation }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  const isRTL = i18n.language === 'ar';
  const emailSchema = z.string().email(t('auth.invalidEmail') || 'Invalid email');
  const backArrow = isRTL ? '→' : '←';

  async function handleSubmit() {
    const result = emailSchema.safeParse(email);
    if (!result.success) {
      setError(result.error.issues[0]?.message || t('auth.invalidEmail'));
      return;
    }
    setError(undefined);
    try {
      await authApi.forgotPassword({ email });
      Alert.alert(t('auth.checkYourEmail'), t('auth.ifAccountExists'), [
        { text: 'OK', onPress: () => navigation.navigate('Login') }
      ]);
    } catch (e) {
      const message = translateNetworkError(extractErrorMessage(e, t('auth.failedRequestReset')));
      Alert.alert(t('common.error'), message);
    }
  }

  return (
    <View style={[styles.outerContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navBack} onPress={() => navigation.goBack()}>
          <Text style={styles.navBackText}>{backArrow}</Text>
        </TouchableOpacity>
        <View style={styles.navbarTitleRow}>
          <Image source={require('../../../../assets/icon.png')} style={styles.navIcon} />
          <Text style={styles.navbarTitle}>{t('app.name', 'Sinkron')}</Text>
        </View>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.brandTitleContainer}>
          <Text style={styles.mainTitle}>{t('auth.forgotPassword')}</Text>
          <Text style={styles.subtitle}>
            {t('auth.ifAccountExists')}
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            placeholder={t('auth.emailPlaceholder')}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <Text style={styles.submitBtnText}>{t('auth.sendResetLink')}  {backArrow}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backToLoginBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.backToLoginText}>{t('auth.backToLogin')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: colors.surface },
  navbar: {
    height: 56,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  navBack: { width: 32 },
  navBackText: { color: colors.textInverse, fontSize: 20, fontWeight: 'bold' },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  navPlaceholder: { width: 32 },
  scrollContent: { padding: spacing.lg },
  brandTitleContainer: { alignItems: 'center', marginTop: spacing.md, marginBottom: spacing.lg },
  mainTitle: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs, lineHeight: 18 },
  form: { gap: spacing.sm },
  label: { fontSize: 12, fontWeight: 'bold', color: colors.textPrimary, marginTop: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.borderLight,
  },
  inputError: { borderColor: colors.accentRed },
  errorText: { color: colors.accentRed, fontSize: 12, marginTop: -2 },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  submitBtnText: { color: colors.textInverse, fontSize: 16, fontWeight: 'bold' },
  backToLoginBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  backToLoginText: { color: colors.textSecondary, fontSize: 14, fontWeight: '600' },
  textRTL: { textAlign: 'right' },
});
