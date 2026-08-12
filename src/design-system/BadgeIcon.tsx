import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing } from './tokens';

interface BadgeIconProps {
  name: string;
  locked?: boolean;
  size?: number;
}

export function BadgeIcon({ name, locked = false, size = 64 }: BadgeIconProps) {
  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }, locked && styles.locked]}>
      <Text style={[styles.initial, locked && styles.lockedText]}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.accentOrange, alignItems: 'center', justifyContent: 'center' },
  locked: { backgroundColor: colors.badgeLocked },
  initial: { fontSize: 24, fontWeight: '700', color: colors.textInverse },
  lockedText: { color: colors.textSecondary },
});