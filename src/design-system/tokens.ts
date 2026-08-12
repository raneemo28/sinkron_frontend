export const colors = {
  primary: '#0B3C5D',
  primaryLight: '#0d4a75',
  accentBlue: '#38BDF8',
  accentBlueLight: '#EEF3FF',
  accentGreen: '#10B981',
  accentOrange: '#F97316',
  accentPurple: '#8B5CF6',
  accentRed: '#EF4444',
  accentPink: '#EC4899',
  textDark: '#1E293B',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#0B3C5D',
  textSecondary: '#64748B',
  textInverse: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  chatUser: '#0B3C5D',
  chatAssistant: '#F1F5F9',
  badgeLocked: '#CBD5E1',
  googleRed: '#EA4335',
  shadow: '#000000',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  h2: { fontSize: 22, fontWeight: '600' as const, lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  overline: { fontSize: 11, fontWeight: '600' as const, lineHeight: 16 },
};

export const habitColors = ['#2E6FE0', '#34C759', '#FF7A45', '#AF52DE', '#FF3B30'];

export function getHabitColor(habitId: string): string {
  let hash = 0;
  for (let i = 0; i < habitId.length; i++) {
    hash = habitId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return habitColors[Math.abs(hash) % habitColors.length];
}