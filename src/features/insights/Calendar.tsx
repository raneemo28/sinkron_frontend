import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { colors, spacing, typography, getHabitColor, radii } from '../../design-system/tokens';
import { getCommitments, createCommitment, updateCommitment, deleteCommitment } from '../../db/repositories/commitmentRepository';
import { useTranslation } from 'react-i18next';
import { Commitment, DAYS, HOURS, hasTimeConflict, isTimeInBlock, parseHourToMinutes } from './Calendar.utils';
import { CommitmentModal } from './CommitmentModal';
import { CALENDAR } from '../../constants';

export default function Calendar() {
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingCommitment, setEditingCommitment] = useState<Commitment | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{ day: string; hour: string } | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    loadCommitments();
  }, []);

  async function loadCommitments() {
    const data = await getCommitments();
    setCommitments(data);
  }

  function handleCellPress(day: string, hour: string) {
    const existing = commitments.find((c) => c.daysOfWeek === day && isTimeInBlock(hour, c.startTime, c.endTime));
    if (existing) {
      setEditingCommitment(existing);
    } else {
      setSelectedSlot({ day, hour });
      setShowCreate(true);
    }
  }

  async function handleCreate(title: string, durationStr: string, intensity: number) {
    if (!selectedSlot) return;
    const duration = Number(durationStr) || CALENDAR.DEFAULT_DURATION_MINUTES;
    const startMinutes = parseHourToMinutes(selectedSlot.hour);
    const endMinutes = startMinutes + duration;
    const startH = Math.floor(startMinutes / 60);
    const startM = startMinutes % 60;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const startTime = `${startH.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')}`;
    const endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;

    if (hasTimeConflict(commitments, selectedSlot.day, startTime, endTime)) {
      Alert.alert(t('calendar.conflict'), t('calendar.conflictMessage'));
      return;
    }

    await createCommitment({ title, startTime, endTime, daysOfWeek: selectedSlot.day, intensity });
    setShowCreate(false);
    setSelectedSlot(null);
    await loadCommitments();
  }

  async function handleUpdate(id: string, title: string, startTime: string, endTime: string, daysOfWeek: string, intensity: number) {
    if (hasTimeConflict(commitments, daysOfWeek, startTime, endTime, id)) {
      Alert.alert(t('calendar.conflict'), t('calendar.conflictMessage'));
      return;
    }
    await updateCommitment(id, { title, startTime, endTime, daysOfWeek, intensity });
    setEditingCommitment(null);
    await loadCommitments();
  }

  async function handleDelete(id: string) {
    await deleteCommitment(id);
    setEditingCommitment(null);
    await loadCommitments();
  }

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <Text style={styles.navbarTitle}>{t('calendar.calendar')}</Text>
      </View>

      <ScrollView horizontal style={styles.horizontalScroll}>
        <View style={styles.gridContainer}>
          <View style={styles.gridHeaderRow}>
            <View style={styles.hourLabelCell} />
            {DAYS.map((day) => (
              <View key={day} style={styles.dayHeaderCell}>
                <Text style={styles.dayHeaderText}>{t(`calendar.${day.toLowerCase()}`)}</Text>
              </View>
            ))}
          </View>

          <ScrollView contentContainerStyle={styles.verticalScrollContent}>
            {HOURS.map((hour) => (
              <View key={hour} style={styles.gridRow}>
                <View style={styles.hourLabelCell}>
                  <Text style={styles.hourLabelText}>{hour}</Text>
                </View>
                {DAYS.map((day) => {
                  const item = commitments.find((c) => c.daysOfWeek === day && isTimeInBlock(hour, c.startTime, c.endTime));
                  return (
                    <TouchableOpacity
                      accessible={true}
                      accessibilityRole="button"
                      key={day}
                      style={[styles.gridCell, item ? { backgroundColor: getHabitColor(item.id) } : null]}
                      onPress={() => handleCellPress(day, hour)}
                    >
                      {item && (
                        <Text style={styles.commitmentText} numberOfLines={2}>{item.title}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>

      {showCreate && selectedSlot && (
        <CommitmentModal
          title={t('calendar.newCommitment')}
          onCreate={handleCreate}
          onClose={() => { setShowCreate(false); setSelectedSlot(null); }}
          t={t}
        />
      )}

      {editingCommitment && (
        <CommitmentModal
          title={t('calendar.editCommitment')}
          commitment={editingCommitment}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onClose={() => setEditingCommitment(null)}
          t={t}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  navbar: { height: 56, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  horizontalScroll: { flex: 1 },
  gridContainer: { width: CALENDAR.HOUR_CELL_WIDTH + (CALENDAR.CELL_WIDTH * 7), backgroundColor: colors.surface },
  gridHeaderRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface, zIndex: 5 },
  hourLabelCell: { width: CALENDAR.HOUR_CELL_WIDTH, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.sm },
  hourLabelText: { fontSize: 10, color: colors.textSecondary },
  dayHeaderCell: { width: CALENDAR.CELL_WIDTH, alignItems: 'center', paddingVertical: spacing.sm },
  dayHeaderText: { fontSize: 12, fontWeight: 'bold', color: colors.textPrimary },
  verticalScrollContent: { paddingBottom: spacing.xl },
  gridRow: { flexDirection: 'row', height: CALENDAR.HOUR_HEIGHT, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  gridCell: { width: CALENDAR.CELL_WIDTH, borderRightWidth: 1, borderRightColor: colors.borderLight, padding: 4, justifyContent: 'center' },
  commitmentText: { fontSize: 10, color: colors.textInverse, fontWeight: 'bold', textAlign: 'center' },
});
