import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { z } from 'zod';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { authApi } from '../../api/auth.api';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage, translateNetworkError } from '../../utils/errorMessages';
import { Screen, AppNavbar, AppField } from '../../design-system/components';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ForgotPasswordScreenNavigation = NativeStackNavigationProp<RootStackParamList, 'ForgotPassword'>;

export default function ForgotPasswordScreen({ navigation }: { navigation: ForgotPasswordScreenNavigation }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const { t } = useTranslation();

  const emailSchema = z.string().email(t('auth.invalidEmail') || 'Invalid email');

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
    <Screen scroll>
      <AppNavbar
        title={t('app.name', 'Sinkron')}
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.brandTitleContainer}>
        <Text style={styles.mainTitle}>{t('auth.forgotPassword')}</Text>
        <Text style={styles.subtitle}>{t('auth.ifAccountExists')}</Text>
      </View>

      <View style={styles.form}>
        <AppField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={error}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitBtnText}>{t('auth.sendResetLink')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backToLoginBtn} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.backToLoginText}>{t('auth.backToLogin')}</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandTitleContainer: { alignItems: 'center', marginTop: spacing.md, marginBottom: spacing.lg },
  mainTitle: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs, lineHeight: 18 },
  form: { gap: spacing.sm, paddingHorizontal: spacing.lg },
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
});
