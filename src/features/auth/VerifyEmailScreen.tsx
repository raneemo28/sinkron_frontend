import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/providers/AuthProvider';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { extractErrorMessage } from '../../utils/errorMessages';

type VerifyEmailScreenRoute = { params?: { token?: string } };
type VerifyEmailScreenNavigation = { navigate: (screen: string, params?: object) => void };

export default function VerifyEmailScreen({ navigation, route }: { navigation: VerifyEmailScreenNavigation; route: VerifyEmailScreenRoute }) {
  const { verifyEmail, user, consentGiven } = useAuth();
  const { t } = useTranslation();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  const token = route?.params?.token;

  const getNextScreen = () => {
    if (user && consentGiven) return 'Main';
    if (user) return 'Consent';
    return 'Login';
  };

  useEffect(() => {
    if (!token) {
      setStatus('success');
      setMessage(
        t(
          'auth.verificationLinkOpened',
          'If the app was opened from your email, verification will happen automatically. Otherwise, please check your inbox and tap the verification link.'
        )
      );
      return;
    }

    verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage(t('auth.emailVerifiedSuccess', 'Your email has been verified successfully! You can now log in.'));
      })
      .catch((e) => {
        setStatus('error');
        setMessage(extractErrorMessage(e, t('auth.invalidOrExpiredToken', 'The verification link is invalid or has expired.')));
      });
  }, [token, verifyEmail]);

  const backArrow = (lang: string) => lang === 'ar' ? '→' : '←';

  return (
    <View style={[styles.container, { paddingTop: spacing.lg, paddingBottom: spacing.lg }]}>
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navBack} onPress={() => navigation.navigate(getNextScreen())}>
          <Text style={styles.navBackText}>{backArrow(t('language', 'en'))}</Text>
        </TouchableOpacity>
        <View style={styles.navbarTitleRow}>
          <Image source={require('../../../assets/icon.png')} style={styles.navIcon} />
          <Text style={styles.navbarTitle}>{t('app.name', 'Sinkron')}</Text>
        </View>
        <View style={styles.navPlaceholder} />
      </View>

      <View style={styles.content}>
        {status === 'loading' && <ActivityIndicator size="large" color={colors.accentBlue} />}
        {status !== 'loading' && (
          <>
            <View style={[styles.iconCircle, { backgroundColor: status === 'success' ? colors.accentGreen + '20' : colors.accentRed + '20' }]}>
              <Text style={[styles.iconText, { color: status === 'success' ? colors.accentGreen : colors.accentRed }]}>
                {status === 'success' ? '✓' : '✗'}
              </Text>
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {status === 'success' ? t('auth.emailVerified', 'Email Verified') : t('auth.verificationFailed', 'Verification Failed')}
            </Text>
            <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
            <TouchableOpacity style={styles.button} onPress={() => navigation.navigate(getNextScreen())}>
              <Text style={styles.buttonText}>{t('auth.continueToLogin', 'Continue to Login')}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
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
  navBackText: { color: colors.textInverse, fontSize: 20, fontWeight: 'bold' },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  navPlaceholder: { width: 32 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  iconText: { fontSize: 40, fontWeight: 'bold' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: spacing.sm, textAlign: 'center' },
  message: { fontSize: 14, textAlign: 'center', marginBottom: spacing.lg, lineHeight: 20 },
  button: { backgroundColor: colors.primary, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radii.lg },
  buttonText: { color: colors.textInverse, fontSize: 16, fontWeight: '600' },
});
