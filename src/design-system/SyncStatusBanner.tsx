import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { colors, spacing, typography } from './tokens';
import { OfflineBanner } from './OfflineBanner';
import { drainSyncQueue } from '../sync/syncQueue';
import { useTranslation } from 'react-i18next';

export function SyncStatusBanner() {
  const [offline, setOffline] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(!state.isConnected);
      if (state.isConnected) {
        drainSyncQueue().catch(() => setSyncFailed(true));
      }
    });
    return () => unsubscribe();
  }, []);

  if (syncFailed) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>{t('common.syncFailedBanner', 'Sync failed — pull to retry')}</Text>
      </View>
    );
  }

  if (offline) {
    return <OfflineBanner />;
  }

  return null;
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.accentRed, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: 'center' },
  text: { color: colors.textInverse, fontSize: 13, fontWeight: '600' },
});