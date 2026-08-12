import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Stack, StackScreen } from '../app/providers';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppTabs from './AppTabs';
import LoginScreen from '../features/auth/LoginScreen';
import RegisterScreen from '../features/auth/RegisterScreen';
import ConsentScreen from '../features/auth/ConsentScreen';
import SplashScreen from '../features/auth/SplashScreen';
import ForgotPasswordScreen from '../features/auth/ForgotPasswordScreen';
import VerifyEmailScreen from '../features/auth/VerifyEmailScreen';
import ResetPasswordScreen from '../features/auth/ResetPasswordScreen';
import { useAuth } from '../app/providers/AuthProvider';
import { SyncStatusBanner } from '../design-system/SyncStatusBanner';
import { useTranslation } from 'react-i18next';
import { colors } from '../design-system/tokens';

function MainScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.navbar}>
        <View style={styles.navBack} />
        <View style={styles.navbarTitleRow}>
          <Text style={styles.navbarTitle}>{t('app.name', 'Sinkron')}</Text>
        </View>
        <View style={styles.navMenu}>
          <SyncStatusBanner />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <AppTabs />
      </View>
    </View>
  );
}

export default function RootNavigator() {
  const { user, loading, consentGiven, sessionReady } = useAuth();
  const { i18n } = useTranslation();

  if (loading || !sessionReady) {
    return <SplashScreen />;
  }

  if (!user) {
    return (
      <Stack screenOptions={{ headerShown: false }} initialRouteName="Login">
        <StackScreen name="Login" component={LoginScreen} />
        <StackScreen name="Register" component={RegisterScreen} />
        <StackScreen name="ForgotPassword" component={ForgotPasswordScreen} />
        <StackScreen name="ResetPassword" component={ResetPasswordScreen} />
        <StackScreen name="VerifyEmail" component={VerifyEmailScreen} />
      </Stack>
    );
  }

  if (!consentGiven) {
    return (
      <Stack screenOptions={{ headerShown: false }} initialRouteName="Consent">
        <StackScreen name="Consent" component={ConsentScreen} />
        <StackScreen name="VerifyEmailConsent" component={VerifyEmailScreen} />
      </Stack>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }} initialRouteName="Main">
      <StackScreen name="Main" component={MainScreen} />
      <StackScreen name="VerifyEmailMain" component={VerifyEmailScreen} />
    </Stack>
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
    paddingHorizontal: 16,
  },
  navBack: { width: 32 },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  navMenu: { width: 32, alignItems: 'flex-end' },
});
