import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, Image } from 'react-native';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';

type ResetPasswordScreenRoute = { params?: { token?: string } };
type ResetPasswordScreenNavigation = { navigate: (screen: string, params?: object) => void; goBack: () => void };

export default function ResetPasswordScreen({ route, navigation }: { route: ResetPasswordScreenRoute; navigation: ResetPasswordScreenNavigation }) {
  const token = route.params?.token ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!token) {
      setError(t('auth.invalidOrExpiredToken', 'The reset link is invalid or has expired.'));
    }
  }, [token]);

  const passwordSchema = z.string()
    .min(8, t('auth.passwordMin'))
    .max(100, t('auth.passwordMax'));

  const handleReset = async () => {
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }
    const result = passwordSchema.safeParse(password);
    if (!result.success) {
      setError(result.error.issues[0]?.message || t('auth.passwordMin'));
      return;
    }
    setError(undefined);
    try {
      await authApi.resetPassword({ token, password });
      Alert.alert(t('common.success'), t('auth.passwordResetSuccess'));
      navigation.navigate('Login');
    } catch (e) {
      Alert.alert(t('common.error'), extractErrorMessage(e, t('auth.failedResetPassword')));
    }
  };

  const backArrow = i18n.language === 'ar' ? '→' : '←';

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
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

      <View style={styles.content}>
        <Text style={styles.title}>{t('auth.resetPassword')}</Text>
        <Text style={styles.subtitle}>{t('auth.resetPasswordSubtitle', 'Enter your new password below.')}</Text>

        <Text style={styles.label}>{t('auth.password')}</Text>
        <TextInput
          style={[styles.input, error && styles.inputError]}
          secureTextEntry
          placeholder={t('auth.newPasswordPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>{t('auth.confirmPasswordLabel', 'Confirm Password')}</Text>
        <TextInput
          style={[styles.input, error && styles.inputError]}
          secureTextEntry
          placeholder={t('auth.confirmPasswordPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        {error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity style={styles.btn} onPress={handleReset}>
          <Text style={styles.btnText}>{t('auth.changePassword')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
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
  content: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: 'bold', color: colors.textPrimary, marginTop: spacing.md, marginBottom: spacing.xs },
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
  error: { color: colors.accentRed, fontSize: 12, marginTop: spacing.sm },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  btnText: { color: colors.textInverse, fontSize: 16, fontWeight: 'bold' },
});
