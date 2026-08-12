import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { colors, spacing, radii, typography } from '../tokens';

interface AppFieldProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function AppField({ label, error, style, ...inputProps }: AppFieldProps) {
  return (
    <View style={[styles.field, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[styles.input, error && styles.inputError]}
        placeholderTextColor={colors.textSecondary}
        {...inputProps}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: 12, fontWeight: 'bold', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.borderLight,
  },
  inputError: { borderColor: colors.accentRed },
  errorText: { color: colors.accentRed, fontSize: 12, marginTop: -2 },
});
