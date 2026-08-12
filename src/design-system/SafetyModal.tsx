import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { colors, spacing, typography, radii } from './tokens';

const EMERGENCY_CONTACTS = [
  { label: 'Local Emergency', value: '999' },
  { label: 'Mental Health Helpline', value: '920033360' },
  { label: 'Suicide Prevention', value: '920033360' },
  { label: 'Crisis Text Line', value: 'Text HOME to 741741' },
];

export default function SafetyModal({ onDismiss }: { onDismiss: () => void }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>Safety Support</Text>
        <Text style={styles.body}>
          We detected language that suggests you may be in distress. You are not alone.
          Please reach out to one of the following resources immediately.
        </Text>

        <View style={styles.list}>
          {EMERGENCY_CONTACTS.map((item) => (
            <TouchableOpacity key={item.label} style={styles.row} onPress={() => {}}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{item.label}</Text>
                <Text style={styles.rowValue}>{item.value}</Text>
              </View>
              <Text style={styles.rowArrow}>›</Text>
              </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
          <Text style={styles.dismissText}>I am safe / Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { width: '100%', backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.sm },
  body: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 22 },
  list: { borderTopWidth: 1, borderTopColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { flex: 1 },
  rowLabel: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
  rowValue: { ...typography.body, color: colors.accentBlue, marginTop: 2 },
  rowArrow: { ...typography.h2, color: colors.textSecondary, marginLeft: spacing.md },
  dismissBtn: { marginTop: spacing.lg, padding: spacing.md, backgroundColor: colors.accentBlue, borderRadius: radii.sm, alignItems: 'center' },
  dismissText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
});