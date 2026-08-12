import { getHabitColor } from '../tokens';

describe('tokens', () => {
  describe('getHabitColor', () => {
    it('should return a color from the palette', () => {
      const color = getHabitColor('some-habit-id');
      expect(['#2E6FE0', '#34C759', '#FF7A45', '#AF52DE', '#FF3B30']).toContain(color);
    });

    it('should return consistent color for same id', () => {
      const color1 = getHabitColor('habit-123');
      const color2 = getHabitColor('habit-123');
      expect(color1).toBe(color2);
    });

    it('should return different colors for different ids', () => {
      const color1 = getHabitColor('habit-abc');
      const color2 = getHabitColor('habit-def');
      expect(color1).not.toBe(color2);
    });
  });
});