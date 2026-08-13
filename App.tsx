import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Providers } from './src/app/providers';
import { I18nProvider } from './src/app/providers/I18nProvider';
import { AuthProvider } from './src/app/providers/AuthProvider';
import { DBProvider } from './src/app/providers/DBProvider';
import { AppQueryClientProvider } from './src/app/providers/QueryClientProvider';
import RootNavigator from './src/navigation/RootNavigator';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { NavigationContainer } from '@react-navigation/native';
import * as DevMenu from 'expo-dev-menu';

const FALLBACK_ERROR = 'App initialization error. Please check logs.';

export const navigationRef: { current: any } = { current: null };

export default function App() {
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: '809307043814-dhcfjs99mo7hkqk4v91rvobp81m6648q.apps.googleusercontent.com',
      offlineAccess: false,
    });

    if (__DEV__) {
      DevMenu.registerDevMenuItems([
        {
          name: 'Open AI Debug',
          callback: () => {
            navigationRef.current?.navigate('AIDebug');
          },
        },
      ]).catch(() => {});
    }
  }, []);

  return (
    <ErrorBoundary fallback={<View style={styles.errorContainer}><Text style={styles.errorText}>{FALLBACK_ERROR}</Text></View>}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <Providers>
            <AppQueryClientProvider>
              <I18nProvider>
                <DBProvider>
                  <AuthProvider>
                    <NavigationContainer
                      ref={navigationRef}
                      linking={{
                        prefixes: ['sinkron://'],
                        config: {
                          screens: {
                            VerifyEmail: 'verify-email',
                            ResetPassword: 'reset-password',
                          },
                        },
                      }}
                    >
                      <RootNavigator />
                    </NavigationContainer>
                  </AuthProvider>
                </DBProvider>
              </I18nProvider>
            </AppQueryClientProvider>
          </Providers>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

class ErrorBoundary extends React.Component<{ fallback: React.ReactNode; children?: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled error:', error);
    Alert.alert('Error', FALLBACK_ERROR);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: '#16295B',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
  },
});
