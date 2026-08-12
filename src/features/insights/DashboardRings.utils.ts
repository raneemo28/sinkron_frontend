import { CALENDAR } from '../../constants';

export type Range = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export function getExpectedOccurrences(range: Range, frequency: string): number {
  const dayCount = range === 'daily' ? 1 : range === 'weekly' ? 7 : range === 'monthly' ? 30 : 90;
  const frequencyDays = frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30;
  return dayCount / frequencyDays;
}

export function getRangeLabel(range: Range): string {
  switch (range) {
    case 'daily': return 'day';
    case 'weekly': return 'week';
    case 'monthly': return 'month';
    case 'quarterly': return 'quarter';
  }
}

export function isInRange(dateStr: string, range: Range): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  if (range === 'daily') {
    return date.toDateString() === now.toDateString();
  }
  if (range === 'weekly') {
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    return date >= weekAgo;
  }
  if (range === 'monthly') {
    const monthAgo = new Date(now);
    monthAgo.setMonth(now.getMonth() - 1);
    return date >= monthAgo;
  }
  const quarterAgo = new Date(now);
  quarterAgo.setMonth(now.getMonth() - 3);
  return date >= quarterAgo;
}
