import { CALENDAR } from '../../constants';

export interface Commitment {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  daysOfWeek: string;
  isSynced: boolean;
  serverId: string | null;
  habitId: string | null;
  createdAt: Date;
}

export function parseTimeStr(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function parseHourToMinutes(hourStr: string): number {
  const [time, ampm] = hourStr.split(' ');
  let [h] = time.split(':').map(Number);
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60;
}

export function formatMinutesToTime(minutes: number): { startTime: string; endTime: string } {
  const startH = Math.floor(minutes / 60);
  const startM = minutes % 60;
  const endH = Math.floor((minutes + CALENDAR.DEFAULT_DURATION_MINUTES) / 60);
  const endM = (minutes + CALENDAR.DEFAULT_DURATION_MINUTES) % 60;
  return {
    startTime: `${startH.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')}`,
    endTime: `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`,
  };
}

export function isTimeInBlock(timeStr: string, start: string, end: string): boolean {
  const target = parseHourToMinutes(timeStr);
  const startTime = parseTimeStr(start);
  const endTime = parseTimeStr(end);
  return target >= startTime && target < endTime;
}

export function hasTimeConflict(
  commitments: Commitment[],
  day: string,
  startTime: string,
  endTime: string,
  excludeId?: string
): boolean {
  const newStart = parseTimeStr(startTime);
  const newEnd = parseTimeStr(endTime);
  return commitments.some((c) => {
    if (c.daysOfWeek !== day) return false;
    if (excludeId && c.id === excludeId) return false;
    const existingStart = parseTimeStr(c.startTime);
    const existingEnd = parseTimeStr(c.endTime);
    return newStart < existingEnd && newEnd > existingStart;
  });
}

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const HOURS = Array.from({ length: CALENDAR.END_HOUR - CALENDAR.START_HOUR }, (_, i) => {
  const h = CALENDAR.START_HOUR + i;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayHour = h > 12 ? h - 12 : h;
  return `${displayHour.toString().padStart(2, '0')}:00 ${ampm}`;
});
