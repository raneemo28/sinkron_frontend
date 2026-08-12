import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { useTranslation } from 'react-i18next';
import { Commitment } from './Calendar.utils';

export interface CommitmentModalProps {
  title: string;
  commitment?: Commitment;
  onCreate?: (title: string, durationStr: string, intensity: number) => Promise<void>;
  onUpdate?: (id: string, title: string, startTime: string, endTime: string, daysOfWeek: string, intensity: number) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
  t: ReturnType<typeof useTranslation>['t'];
}

export function CommitmentModal({ title, commitment, onCreate, onUpdate, onDelete, onClose, t }: CommitmentModalProps) {
  const isEdit = !!commitment;
  const [titleVal, setTitle] = useState(commitment?.title || '');
  const [duration, setDuration] = useState(
    commitment ? String(parseTimeStr(commitment.endTime) - parseTimeStr(commitment.startTime)) : String(60)
  );
  const [intensity, setIntensity] = useState(commitment ? String((commitment as any).intensity ?? 1) : '1');

  function parseTimeStr(timeStr: string) {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }

  async function handleSave() {
    if (isEdit && onUpdate && commitment) {
      const durationNum = Number(duration) || 60;
      const startMinutes = parseTimeStr(commitment.startTime);
      const startH = Math.floor(startMinutes / 60);
      const startM = startMinutes % 60;
      const endMinutes = startMinutes + durationNum;
      const endH = Math.floor(endMinutes / 60);
      const endM = endMinutes % 60;
      const startTime = `${startH.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')}`;
      const endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
      const intensityNum = Math.max(1, Math.min(10, Number(intensity) || 1));
      await onUpdate(commitment.id, titleVal, startTime, endTime, commitment.daysOfWeek, intensityNum);
    } else if (onCreate) {
      const intensityNum = Math.max(1, Math.min(10, Number(intensity) || 1));
      await onCreate(titleVal, duration, intensityNum);
    }
  }

  async function handleDelete() {
    if (onDelete && commitment) {
      Alert.alert(
        t('calendar.deleteCommitment'),
        t('calendar.deleteCommitmentConfirm'),
        [
          { text: t('calendar.cancel'), style: 'cancel' },
          { text: t('calendar.delete'), style: 'destructive', onPress: () => onDelete(commitment.id) },
        ]
      );
    }
  }

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modal}>
        <Text style={styles.modalTitle}>{title}</Text>
        <TextInput
          style={styles.input}
          placeholder={t('calendar.title')}
          value={titleVal}
          onChangeText={setTitle}
          placeholderTextColor={colors.textSecondary}
        />
        <TextInput
          style={styles.input}
          placeholder={t('calendar.duration')}
          keyboardType="numeric"
          value={duration}
          onChangeText={setDuration}
          placeholderTextColor={colors.textSecondary}
        />
        <TextInput
          style={styles.input}
          placeholder={t('calendar.intensity')}
          keyboardType="numeric"
          value={intensity}
          onChangeText={setIntensity}
          placeholderTextColor={colors.textSecondary}
        />
        <View style={styles.modalActions}>
          {isEdit && (
            <TouchableOpacity style={[styles.modalBtn, styles.deleteBtn]} onPress={handleDelete}>
              <Text style={styles.deleteText}>{t('calendar.delete')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={onClose}>
            <Text style={styles.cancelText}>{t('calendar.cancel')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleSave}>
            <Text style={styles.saveText}>{t('calendar.save')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  modal: { width: '85%', backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary, marginBottom: spacing.md },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.sm, color: colors.textPrimary },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  modalBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md },
  cancelBtn: { backgroundColor: colors.border },
  saveBtn: { backgroundColor: colors.accentBlue },
  deleteBtn: { backgroundColor: colors.accentRed },
  cancelText: { color: colors.textPrimary, fontWeight: 'bold' },
  saveText: { color: colors.textInverse, fontWeight: 'bold' },
  deleteText: { color: colors.textInverse, fontWeight: 'bold' },
});
