import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/providers/AuthProvider';
import { colors, spacing, typography, radii } from '../../design-system/tokens';
import { extractErrorMessage } from '../../utils/errorMessages';
import { Screen, AppNavbar } from '../../design-system/components';
import { RootStackParamList } from '../../navigation/RootStackParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type VerifyEmailScreenNavigation = NativeStackNavigationProp<RootStackParamList, 'VerifyEmail'>;

interface VerifyEmailScreenRoute {
  params?: { token?: string };
}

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

  return (
    <Screen scroll>
      <AppNavbar
        title={t('app.name', 'Sinkron')}
        showBack
        onBack={() => navigation.navigate(getNextScreen())}
      />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  iconText: { fontSize: 40, fontWeight: 'bold' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: spacing.sm, textAlign: 'center' },
  message: { fontSize: 14, textAlign: 'center', marginBottom: spacing.lg, lineHeight: 20 },
  button: { backgroundColor: colors.primary, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radii.lg },
  buttonText: { color: colors.textInverse, fontSize: 16, fontWeight: '600' },
});
