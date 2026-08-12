import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing } from './tokens';

interface FlameStreakProps {
  count: number;
  label?: string;
}

export function FlameStreak({ count, label }: FlameStreakProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🔥</Text>
      <View>
        <Text style={styles.count}>{count}</Text>
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  icon: { fontSize: 24 },
  count: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  label: { fontSize: 13, color: colors.textSecondary },
});