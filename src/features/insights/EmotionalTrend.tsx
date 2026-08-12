import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { Svg, Polyline, Line, Text as SvgText } from 'react-native-svg';
import { colors, spacing, typography } from '../../design-system/tokens';
import { db } from '../../db/client';
import { localEntryAnalysis } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - spacing.lg * 2;
const CHART_HEIGHT = 160;

type Range = 'daily' | 'weekly' | 'monthly' | 'quarterly';

interface EmotionalTrendProps {
  range?: Range;
}

export default function EmotionalTrend({ range = 'weekly' }: EmotionalTrendProps) {
  const [points, setPoints] = useState<{ x: number; y: number; date: string; mood: number }[]>([]);
  const [currentRange, setCurrentRange] = useState<Range>(range);
  const { t } = useTranslation();

  useEffect(() => {
    setCurrentRange(range);
    loadData(range);
  }, [range]);

  async function loadData(r: Range) {
    const data = await db.query.localEntryAnalysis.findMany({
      orderBy: (t: any) => t.createdAt,
    });
    const filtered = data.filter((e: any) => isInRange(e.createdAt, r));
    if (!filtered.length) {
      setPoints([]);
      return;
    }
    const max = filtered.length;
    const mapped = filtered.map((entry: any, idx: number) => ({
      x: (idx / (max - 1)) * CHART_WIDTH,
      y: CHART_HEIGHT - ((entry.moodRating ?? 0) + 1) / 2 * CHART_HEIGHT,
      date: new Date(entry.createdAt).toLocaleDateString(),
      mood: entry.moodRating ?? 0,
    }));
    setPoints(mapped);
  }

  if (!points.length) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t('dashboard.emotionalTrend', 'Emotional Trend')}</Text>
        <Text style={styles.empty}>{t('dashboard.noEntriesYet', 'No entries yet. Start journaling to see your trend.')}</Text>
      </View>
    );
  }

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t('dashboard.emotionalTrend', 'Emotional Trend')}</Text>
        <View style={styles.segmentRow}>
          {(['daily', 'weekly', 'monthly', 'quarterly'] as Range[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.segmentBtn, currentRange === r && styles.segmentBtnActive]}
              onPress={() => { setCurrentRange(r); loadData(r); }}
            >
              <Text style={[styles.segmentText, currentRange === r && styles.segmentTextActive]}>
                {t(`dashboard.${r}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
        <Line x1={0} y1={CHART_HEIGHT} x2={CHART_WIDTH} y2={CHART_HEIGHT} stroke={colors.border} strokeWidth={1} />
        <Line x1={0} y1={0} x2={0} y2={CHART_HEIGHT} stroke={colors.border} strokeWidth={1} />
        <Polyline points={polyline} fill="none" stroke={colors.accentBlue} strokeWidth={3} />
        {points.map((p, idx) => (
          <SvgText key={idx} x={p.x} y={CHART_HEIGHT + 16} fontSize={10} fill={colors.textSecondary} textAnchor="middle">
            {formatLabel(p.date, currentRange)}
          </SvgText>
        ))}
      </Svg>
      <View style={styles.legend}>
        <Text style={styles.legendText}>-1 ({t('dashboard.moodLow')})</Text>
        <Text style={styles.legendText}>+1 ({t('dashboard.moodHigh')})</Text>
      </View>
    </View>
  );
}

function isInRange(date: Date | string, r: Range): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  if (r === 'daily') return d.toDateString() === now.toDateString();
  if (r === 'weekly') {
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    return d >= weekAgo;
  }
  if (r === 'monthly') {
    const monthAgo = new Date(now);
    monthAgo.setMonth(now.getMonth() - 1);
    return d >= monthAgo;
  }
  const quarterAgo = new Date(now);
  quarterAgo.setMonth(now.getMonth() - 3);
  return d >= quarterAgo;
}

function formatLabel(dateStr: string, r: Range): string {
  const d = new Date(dateStr);
  if (r === 'daily') return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (r === 'weekly') return d.toLocaleDateString([], { weekday: 'short' });
  if (r === 'monthly') return d.getDate().toString();
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, padding: spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.textPrimary },
  segmentRow: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 6, padding: 2 },
  segmentBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 4 },
  segmentBtnActive: { backgroundColor: colors.surface },
  segmentText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  segmentTextActive: { color: colors.textPrimary },
  empty: { ...typography.body, color: colors.textSecondary, marginTop: spacing.lg },
  legend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  legendText: { ...typography.caption, color: colors.textSecondary },
});
