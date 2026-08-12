import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../app/providers/AuthProvider';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage, translateNetworkError } from '../../utils/errorMessages';
import { Screen, AppNavbar, AppField } from '../../design-system/components';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type LoginScreenNavigation = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: { navigation: LoginScreenNavigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { login } = useAuth();
  const { t, i18n } = useTranslation();

  const handleLogin = async () => {
    const schema = z.object({
      email: z.string().email(t('auth.invalidEmail')),
      password: z.string().min(1, t('auth.invalidPassword')),
    });

    const result = schema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors: typeof errors = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0] as keyof typeof errors;
        fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    try {
      await login(email, password);
    } catch (e: any) {
      const message = translateNetworkError(extractErrorMessage(e, t('auth.loginFailed')));
      Alert.alert(t('common.error'), message);
    }
  };

  return (
    <Screen scroll>
      <AppNavbar
        title={t('app.name', 'Sinkron')}
        showBack={false}
      />
      <View style={styles.brandTitleContainer}>
        <Text style={styles.mainTitle}>{t('auth.welcomeBack')}</Text>
        <Text style={styles.subtitle}>{t('auth.welcomeBackSubtitle')}</Text>
      </View>

      <View style={styles.form}>
        <AppField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
        />
        <View style={styles.passwordHeader}>
          <Text style={styles.label}>{t('auth.password')}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotLink}>{t('auth.forgotPassword')}</Text>
          </TouchableOpacity>
        </View>
        <AppField
          placeholder={t('auth.passwordPlaceholder')}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleLogin}>
          <Text style={styles.submitBtnText}>{t('auth.signIn')}</Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t('auth.orSignInWith')}</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.googleBtn} onPress={() => {}}>
          <Text style={styles.googleIcon}>G</Text>
          <Text style={styles.googleText}>{t('auth.continueWithGoogle')}</Text>
        </TouchableOpacity>

        <View style={styles.footerRow}>
          <Text style={styles.footerLabel}>{t('auth.dontHaveAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.footerLink}>{t('auth.createAccount')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandTitleContainer: { alignItems: 'center', marginTop: spacing.md, marginBottom: spacing.lg },
  mainTitle: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs, lineHeight: 18 },
  form: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  label: { fontSize: 12, fontWeight: 'bold', color: colors.textPrimary, marginTop: spacing.xs },
  passwordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  forgotLink: { fontSize: 11, fontWeight: 'bold', color: colors.accentBlue },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  submitBtnText: { color: colors.textInverse, fontSize: 16, fontWeight: 'bold' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: spacing.sm, fontSize: 12, color: colors.textSecondary },
  googleBtn: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  googleIcon: { fontWeight: 'bold', fontSize: 16, color: colors.googleRed },
  googleText: { fontSize: 14, fontWeight: '600', color: colors.textDark },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  footerLabel: { fontSize: 13, color: colors.textSecondary },
  footerLink: { fontSize: 13, fontWeight: 'bold', color: colors.accentBlue },
});
