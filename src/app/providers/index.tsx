import React, { ReactNode, useEffect, useState } from 'react';
import { I18nManager, PixelRatio } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { initLanguage } from '../../i18n';
import { useSettingsStore } from '../../store/settingsStore';
import { ErrorBoundary } from '../../design-system/ErrorBoundary';

SplashScreen.preventAutoHideAsync();

const StackNavigator = createNativeStackNavigator();
const TabNavigator = createBottomTabNavigator();

export const Stack = StackNavigator.Navigator;
export const StackScreen = StackNavigator.Screen;
export const Tabs = TabNavigator.Navigator;
export const TabScreen = TabNavigator.Screen;

export function Providers({ children }: { children: ReactNode }) {
  const [fontsLoaded] = useFonts({
    // Add custom fonts here if needed
  });
  const [languageReady, setLanguageReady] = useState(false);
  const settingsLoaded = useSettingsStore((s) => s._loaded);

  useEffect(() => {
    initLanguage().then(() => {
      setLanguageReady(true);
      SplashScreen.hideAsync();
    }).catch(() => {
      setLanguageReady(true);
      SplashScreen.hideAsync();
    });
    useSettingsStore.getState().load();
  }, []);

  useEffect(() => {
    if (fontsLoaded && languageReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, languageReady]);

  if (!fontsLoaded || !languageReady) return null;

  return (
    <ErrorBoundary>
      <StatusBar style="light" />
      {children}
    </ErrorBoundary>
  );
}