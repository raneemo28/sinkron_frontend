import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../app/providers/AuthProvider';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage, translateNetworkError } from '../../utils/errorMessages';
import { getLocales } from 'expo-localization';
import { Screen, AppNavbar, AppField } from '../../design-system/components';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RegisterScreenNavigation = NativeStackNavigationProp<RootStackParamList, 'Register'>;

const PASSWORD_REGEX = /^((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

export default function RegisterScreen({ navigation }: { navigation: RegisterScreenNavigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const { register } = useAuth();
  const { t } = useTranslation();

  const handleRegister = async () => {
    const timezone = (getLocales()[0] as any)?.timeZone || 'UTC';
    
    const schema = z.object({
      name: z.string().optional(),
      email: z.string().email(t('auth.invalidEmail')),
      password: z.string()
        .min(8, t('auth.passwordMin'))
        .max(100, t('auth.passwordMax'))
        .regex(PASSWORD_REGEX, t('auth.strongPassword')),
    });

    const result = schema.safeParse({ name, email, password });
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
      const response = await register(email, password, timezone);
      Alert.alert(
        t('common.success'),
        response.message || t('auth.checkYourEmail'),
        [{ text: 'OK', onPress: () => navigation.navigate('VerifyEmail' as any) }]
      );
    } catch (e: any) {
      const message = translateNetworkError(extractErrorMessage(e, t('auth.registrationFailed')));
      Alert.alert(t('common.error'), message);
    }
  };

  return (
    <Screen scroll>
      <AppNavbar
        title={t('app.name', 'Sinkron')}
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.brandTitleContainer}>
        <Text style={styles.mainTitle}>{t('auth.createAccountTitle')}</Text>
        <Text style={styles.subtitle}>{t('auth.createAccountSubtitle')}</Text>
      </View>

      <View style={styles.form}>
        <AppField
          label={t('auth.fullName')}
          placeholder={t('auth.namePlaceholder')}
          value={name}
          onChangeText={setName}
          error={errors.name}
        />
        <AppField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
        />
        <AppField
          label={t('auth.password')}
          placeholder={t('auth.passwordPlaceholderRegister')}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleRegister}>
          <Text style={styles.submitBtnText}>{t('auth.signUp')}</Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t('auth.orSignUpWith')}</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.googleBtn} onPress={() => {}}>
          <Text style={styles.googleIcon}>G</Text>
          <Text style={styles.googleText}>{t('auth.google')}</Text>
        </TouchableOpacity>

        <View style={styles.footerRow}>
          <Text style={styles.footerLabel}>{t('auth.alreadyHaveAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>{t('auth.logIn')}</Text>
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
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: spacing.sm, fontSize: 12, color: colors.textSecondary },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  submitBtnText: { color: colors.textInverse, fontSize: 16, fontWeight: 'bold' },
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
