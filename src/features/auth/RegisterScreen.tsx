import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, ScrollView, Image } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../app/providers/AuthProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage, translateNetworkError } from '../../utils/errorMessages';
import { getLocales } from 'expo-localization';

const PASSWORD_REGEX = /^((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

type RegisterScreenNavigation = { navigate: (screen: string, params?: object) => void; goBack: () => void };

export default function RegisterScreen({ navigation }: { navigation: RegisterScreenNavigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const { register } = useAuth();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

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
        [{ text: 'OK', onPress: () => navigation.navigate('VerifyEmail') }]
      );
    } catch (e: any) {
      const message = translateNetworkError(extractErrorMessage(e, t('auth.registrationFailed')));
      Alert.alert(t('common.error'), message);
    }
  };

  const backArrow = i18n.language === 'ar' ? '→' : '←';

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
          <Text style={styles.mainTitle}>{t('auth.createAccountTitle')}</Text>
          <Text style={styles.subtitle}>
            {t('auth.createAccountSubtitle')}
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>{t('auth.fullName')}</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder={t('auth.namePlaceholder')}
            placeholderTextColor={colors.textSecondary}
            value={name}
            onChangeText={setName}
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder={t('auth.emailPlaceholder')}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

          <Text style={styles.label}>{t('auth.password')}</Text>
          <TextInput
            style={[styles.input, errors.password && styles.inputError]}
            placeholder={t('auth.passwordPlaceholderRegister')}
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

          <TouchableOpacity style={styles.submitBtn} onPress={handleRegister}>
            <Text style={styles.submitBtnText}>{t('auth.signUp')}  {backArrow}</Text>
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

