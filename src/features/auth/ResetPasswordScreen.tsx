import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../utils/errorMessages';
import { Screen, AppNavbar, AppField } from '../../design-system/components';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ResetPasswordScreenNavigation = NativeStackNavigationProp<RootStackParamList, 'ResetPassword'>;

interface ResetPasswordScreenRoute {
  params?: { token?: string };
}

export default function ResetPasswordScreen({ route, navigation }: { route: ResetPasswordScreenRoute; navigation: ResetPasswordScreenNavigation }) {
  const token = route.params?.token ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string>();
  const { t } = useTranslation();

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
      await authApi.resetPassword({ token, newPassword: password });
      Alert.alert(t('common.success'), t('auth.passwordResetSuccess'));
      navigation.navigate('Login');
    } catch (e) {
      Alert.alert(t('common.error'), extractErrorMessage(e, t('auth.failedResetPassword')));
    }
  };

  return (
    <Screen scroll>
      <AppNavbar
        title={t('app.name', 'Sinkron')}
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.content}>
        <Text style={styles.title}>{t('auth.resetPassword')}</Text>
        <Text style={styles.subtitle}>{t('auth.resetPasswordSubtitle', 'Enter your new password below.')}</Text>

        <AppField
          label={t('auth.password')}
          placeholder={t('auth.newPasswordPlaceholder')}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={error}
        />
        <AppField
          label={t('auth.confirmPasswordLabel', 'Confirm Password')}
          placeholder={t('auth.confirmPasswordPlaceholder')}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          error={error}
        />

        <TouchableOpacity style={styles.btn} onPress={handleReset}>
          <Text style={styles.btnText}>{t('auth.changePassword')}</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 18 },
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
