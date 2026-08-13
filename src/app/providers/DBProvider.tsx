import React, { ReactNode, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { initializeDatabase } from '../../db/client';
import { colors, spacing } from '../../design-system/tokens';

export function DBProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    async function init() {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('Database initialization timed out'));
        }, 15000);
      });

      try {
        await Promise.race([initializeDatabase(), timeoutPromise]);
      } catch (e: any) {
        console.error('Failed to initialize database:', e);
        setError(e.message || 'Database initialization failed');
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) {
          setReady(true);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) {
    return (
      <View style={styles.loadingContainer}>
        <Image source={require('../../../assets/icon.png')} style={styles.logo} resizeMode="contain" />
        <ActivityIndicator size="large" color={colors.accentBlue} style={styles.spinner} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: spacing.lg,
  },
  spinner: {
    marginTop: spacing.md,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    padding: 24,
  },
  errorText: {
    color: colors.accentRed,
    fontSize: 16,
    textAlign: 'center',
  },
});
